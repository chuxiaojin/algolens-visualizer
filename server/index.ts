import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { db, getDbPath, initDatabase } from './db';
import { LESSONS, STAGES, executeLessonTracer } from '../src/engine/tracers/index';
import { runSandboxCode } from './sandboxRunner';
import { buildContextualExplanation } from './aiTutor';

initDatabase();

const SESSION_TOKEN = process.env.ALGOLENS_SESSION_TOKEN || crypto.randomBytes(24).toString('hex');
const port = Number(process.env.PORT ?? 8788);
const NATIVE_SANDBOX_ENABLED = process.env.ALGOLENS_ENABLE_LOCAL_NATIVE_SANDBOX === '1';

const ALLOWED_ORIGINS = new Set([
  `http://127.0.0.1:${port}`,
  `http://localhost:${port}`,
  'http://127.0.0.1:5173',
  'http://localhost:5173',
]);

const app = Fastify({ logger: false });

// 严格本地白名单校验，防止恶意网页通过 CORS/CSRF 向 127.0.0.1 发起本地编译执行
app.addHook('onRequest', async (req, reply) => {
  const origin = req.headers.origin;
  if (origin) {
    if (!ALLOWED_ORIGINS.has(origin)) {
      return reply.code(403).send({ error: `Forbidden cross-origin request from ${origin}` });
    }
    reply.header('Access-Control-Allow-Origin', origin);
    reply.header('Vary', 'Origin');
    reply.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    reply.header('Access-Control-Allow-Headers', 'Content-Type, x-algolens-token');
  }
  if (req.method === 'OPTIONS') {
    return reply.code(204).send();
  }
});

app.get('/api/health', async () => {
  return {
    status: 'ok',
    dbPath: getDbPath(),
    lessonsCount: LESSONS.length,
    nativeSandboxEnabled: NATIVE_SANDBOX_ENABLED,
  };
});

app.get('/api/session', async () => {
  return {
    sessionToken: SESSION_TOKEN,
    nativeSandboxEnabled: NATIVE_SANDBOX_ENABLED,
  };
});

app.get('/api/curriculum', async () => {
  return { stages: STAGES, lessons: LESSONS };
});

app.get('/api/lessons/:id', async (req, reply) => {
  const { id } = req.params as { id: string };
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) return reply.code(404).send({ error: 'Lesson not found' });
  const guidePath = path.resolve(process.cwd(), 'lessons', id, 'guide.md');
  const guide = fs.existsSync(guidePath) ? fs.readFileSync(guidePath, 'utf-8') : '';
  return { lesson, guide };
});

app.post('/api/trace/:id', async (req, reply) => {
  const { id } = req.params as { id: string };
  const body =
    (req.body as {
      input?: Record<string, unknown>;
      controls?: Record<string, unknown>;
      faults?: Record<string, boolean>;
    }) ?? {};
  try {
    return executeLessonTracer(id, body.input, body.controls, body.faults);
  } catch (err) {
    return reply.code(400).send({ error: (err as Error).message });
  }
});

app.get('/api/state', async () => {
  const user = db.prepare(`SELECT * FROM users WHERE id = 'local-learner'`).get() as any;
  const progressRows = db.prepare(`SELECT * FROM user_progress WHERE user_id = 'local-learner'`).all() as any[];
  const bookmarkRows = db
    .prepare(`SELECT * FROM note_bookmarks WHERE user_id = 'local-learner' ORDER BY created_at DESC`)
    .all() as any[];
  const wrongRows = db
    .prepare(`SELECT * FROM wrong_answers WHERE user_id = 'local-learner' ORDER BY last_wrong_at DESC`)
    .all() as any[];

  return {
    profile: user
      ? {
          id: user.id,
          username: user.username,
          preferredLang: user.preferred_lang,
          themeMode: user.theme_mode,
          colorblindMode: Boolean(user.colorblind_mode),
          defaultSpeed: user.default_speed,
          preferMajorSteps: Boolean(user.prefer_major_steps),
        }
      : null,
    progress: progressRows.map((r) => ({
      lessonId: r.lesson_id,
      status: r.status,
      masteryScore: r.mastery_score,
      lastStepIndex: r.last_step_index,
      lastVisitedAt: r.last_visited_at,
    })),
    bookmarks: bookmarkRows.map((b) => ({
      id: b.id,
      lessonId: b.lesson_id,
      lessonTitle: b.lesson_title,
      stepIndex: b.step_index,
      inputSnapshot: JSON.parse(b.snapshot_state || '{}'),
      markdownNote: b.markdown_note,
      summaryText: b.summary_text,
      createdAt: b.created_at,
    })),
    wrongAnswers: wrongRows.map((w) => ({
      id: w.id,
      exerciseId: w.exercise_id,
      lessonId: w.lesson_id,
      title: w.title,
      prompt: w.prompt,
      userAnswer: w.user_answer,
      explanation: w.explanation,
      stepIndex: w.step_index,
      wrongCount: w.wrong_count,
      nextReviewAt: w.next_review_at,
      lastWrongAt: w.last_wrong_at,
    })),
  };
});

app.put('/api/profile', async (req) => {
  const body = (req.body as Record<string, unknown>) ?? {};
  const current = db.prepare(`SELECT * FROM users WHERE id = 'local-learner'`).get() as any;
  const preferredLang = String(body.preferredLang ?? current.preferred_lang);
  const themeMode = String(body.themeMode ?? current.theme_mode);
  const colorblindMode = body.colorblindMode !== undefined ? (body.colorblindMode ? 1 : 0) : current.colorblind_mode;
  const defaultSpeed = Number(body.defaultSpeed ?? current.default_speed);
  const preferMajorSteps =
    body.preferMajorSteps !== undefined ? (body.preferMajorSteps ? 1 : 0) : current.prefer_major_steps;

  db.prepare(
    `UPDATE users SET preferred_lang=?, theme_mode=?, colorblind_mode=?, default_speed=?, prefer_major_steps=? WHERE id='local-learner'`
  ).run(preferredLang, themeMode, colorblindMode, defaultSpeed, preferMajorSteps);
  return { ok: true };
});

app.post('/api/progress', async (req) => {
  const body = req.body as {
    lessonId: string;
    status: string;
    masteryScore: number;
    lastStepIndex: number;
  };
  const now = new Date().toISOString();
  const id = `prog_local-learner_${body.lessonId}`;
  db.prepare(
    `INSERT INTO user_progress (id, user_id, lesson_id, status, mastery_score, last_step_index, last_visited_at)
     VALUES (?, 'local-learner', ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, lesson_id) DO UPDATE SET
       status = CASE WHEN user_progress.status = 'mastered' THEN 'mastered' ELSE excluded.status END,
       mastery_score = MAX(user_progress.mastery_score, excluded.mastery_score),
       last_step_index = excluded.last_step_index,
       last_visited_at = excluded.last_visited_at`
  ).run(id, body.lessonId, body.status, body.masteryScore ?? 0, body.lastStepIndex ?? 0, now);
  return { ok: true };
});

app.post('/api/bookmarks', async (req) => {
  const body = req.body as {
    lessonId: string;
    lessonTitle: string;
    stepIndex: number;
    inputSnapshot: Record<string, unknown>;
    markdownNote: string;
    summaryText: string;
  };
  const id = `bm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO note_bookmarks (id, user_id, lesson_id, lesson_title, step_index, snapshot_state, markdown_note, summary_text, created_at)
     VALUES (?, 'local-learner', ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.lessonId,
    body.lessonTitle,
    body.stepIndex,
    JSON.stringify(body.inputSnapshot ?? {}),
    body.markdownNote ?? '',
    body.summaryText ?? '',
    now
  );
  return {
    ok: true,
    bookmark: {
      id,
      lessonId: body.lessonId,
      lessonTitle: body.lessonTitle,
      stepIndex: body.stepIndex,
      inputSnapshot: body.inputSnapshot ?? {},
      markdownNote: body.markdownNote ?? '',
      summaryText: body.summaryText ?? '',
      createdAt: now,
    },
  };
});

app.delete('/api/bookmarks/:id', async (req) => {
  const { id } = req.params as { id: string };
  db.prepare(`DELETE FROM note_bookmarks WHERE id = ? AND user_id = 'local-learner'`).run(id);
  return { ok: true };
});

app.post('/api/submissions', async (req) => {
  const body = req.body as {
    exerciseId: string;
    lessonId: string;
    title: string;
    prompt: string;
    userAnswer: string;
    isCorrect: boolean;
    explanation: string;
    stepIndex: number;
  };
  const now = new Date().toISOString();
  const subId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  db.prepare(
    `INSERT INTO submissions (id, user_id, exercise_id, lesson_id, language, user_code, is_correct, failed_snapshot, created_at)
     VALUES (?, 'local-learner', ?, ?, 'interactive', ?, ?, ?, ?)`
  ).run(
    subId,
    body.exerciseId,
    body.lessonId,
    body.userAnswer,
    body.isCorrect ? 1 : 0,
    JSON.stringify({ stepIndex: body.stepIndex }),
    now
  );

  if (!body.isCorrect) {
    const nextReview = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
    const waId = `wa_${body.exerciseId}`;
    db.prepare(
      `INSERT INTO wrong_answers (id, user_id, exercise_id, lesson_id, title, prompt, user_answer, explanation, step_index, wrong_count, next_review_at, last_wrong_at)
       VALUES (?, 'local-learner', ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
       ON CONFLICT(user_id, exercise_id) DO UPDATE SET
         wrong_count = wrong_answers.wrong_count + 1,
         user_answer = excluded.user_answer,
         step_index = excluded.step_index,
         next_review_at = excluded.next_review_at,
         last_wrong_at = excluded.last_wrong_at`
    ).run(
      waId,
      body.exerciseId,
      body.lessonId,
      body.title,
      body.prompt,
      body.userAnswer,
      body.explanation,
      body.stepIndex,
      nextReview,
      now
    );
  }
  return { ok: true };
});

app.post('/api/feedback', async (req) => {
  const body = req.body as { lessonId: string; stepId: number; comment: string; inputSnapshot?: unknown };
  const id = `fb_${Date.now()}`;
  db.prepare(
    `INSERT INTO step_feedback (id, lesson_id, step_id, comment, input_snapshot, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.lessonId,
    body.stepId ?? 0,
    body.comment ?? '这一步没看懂',
    JSON.stringify(body.inputSnapshot ?? {}),
    new Date().toISOString()
  );
  return { ok: true, id };
});

app.post('/api/sandbox/run', async (req, reply) => {
  const token = req.headers['x-algolens-token'];
  if (token !== SESSION_TOKEN) {
    return reply.code(403).send({
      ok: false,
      steps: [],
      error: '缺少或无效的会话安全令牌 (x-algolens-token)，请求已拦截。',
    });
  }
  if (!NATIVE_SANDBOX_ENABLED) {
    return reply.code(403).send({
      ok: false,
      steps: [],
      error:
        '出于本机安全考虑，宿主机原生 C++/Python 运行默认关闭。请切换至 JS 在浏览器 Web Worker 零权限沙盒中运行，或设置环境变量 ALGOLENS_ENABLE_LOCAL_NATIVE_SANDBOX=1 后启动服务。',
    });
  }
  const body = req.body as { language: 'cpp' | 'python'; code: string };
  if (!body || !body.code || (body.language !== 'cpp' && body.language !== 'python')) {
    return reply.code(400).send({ ok: false, steps: [], error: '参数错误：仅支持 cpp 或 python 本地受信任执行。' });
  }
  return await runSandboxCode(body.language, body.code);
});

app.post('/api/ai/explain', async (req) => {
  const body = req.body as any;
  return await buildContextualExplanation(body);
});

// Serve built frontend if present
const distDir = path.resolve(process.cwd(), '_work', 'output', 'dist');
if (fs.existsSync(distDir)) {
  await app.register(fastifyStatic, {
    root: distDir,
    prefix: '/',
  });
  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api/')) {
      return reply.code(404).send({ error: 'API route not found' });
    }
    return reply.sendFile('index.html');
  });
}

app.listen({ port, host: '127.0.0.1' }, (err, address) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`AlgoLens backend listening on ${address} (nativeSandbox=${NATIVE_SANDBOX_ENABLED})`);
});
