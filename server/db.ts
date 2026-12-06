import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { LESSONS, STAGES } from '../src/engine/tracers/curriculumData';

const workDataDir = path.resolve(process.cwd(), '_work', 'data');
fs.mkdirSync(workDataDir, { recursive: true });
const dbPath = path.join(workDataDir, 'algolens.sqlite');

export const db = new DatabaseSync(dbPath);

/**
 * 第 8.4 节 ER 图完整建表与种子初始化
 */
export function initDatabase(): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      preferred_lang TEXT NOT NULL DEFAULT 'cpp',
      theme_mode TEXT NOT NULL DEFAULT 'light',
      colorblind_mode INTEGER NOT NULL DEFAULT 0,
      default_speed REAL NOT NULL DEFAULT 1.0,
      prefer_major_steps INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stages (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      stage_id TEXT NOT NULL,
      title TEXT NOT NULL,
      is_optional INTEGER NOT NULL DEFAULT 0,
      doc_markdown_path TEXT NOT NULL,
      prerequisite_ids TEXT NOT NULL,
      FOREIGN KEY (stage_id) REFERENCES stages(id)
    );

    CREATE TABLE IF NOT EXISTS visualization_presets (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      renderer_type TEXT NOT NULL,
      default_input TEXT NOT NULL,
      edge_cases TEXT NOT NULL,
      code_templates TEXT NOT NULL,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      type TEXT NOT NULL,
      prompt_payload TEXT NOT NULL,
      answer_spec TEXT NOT NULL,
      explanation TEXT NOT NULL,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS user_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      status TEXT NOT NULL,
      mastery_score REAL NOT NULL DEFAULT 0,
      last_step_index INTEGER NOT NULL DEFAULT 0,
      last_visited_at TEXT NOT NULL,
      UNIQUE(user_id, lesson_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      language TEXT NOT NULL,
      user_code TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      failed_snapshot TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS note_bookmarks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      lesson_title TEXT NOT NULL,
      step_index INTEGER NOT NULL,
      snapshot_state TEXT NOT NULL,
      markdown_note TEXT NOT NULL,
      summary_text TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS wrong_answers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      user_answer TEXT NOT NULL,
      explanation TEXT NOT NULL,
      step_index INTEGER NOT NULL,
      wrong_count INTEGER NOT NULL DEFAULT 1,
      next_review_at TEXT NOT NULL,
      last_wrong_at TEXT NOT NULL,
      UNIQUE(user_id, exercise_id)
    );

    CREATE TABLE IF NOT EXISTS step_feedback (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      step_id INTEGER NOT NULL,
      comment TEXT NOT NULL,
      input_snapshot TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO users (id, username, preferred_lang, theme_mode, colorblind_mode, default_speed, prefer_major_steps, created_at)
     VALUES ('local-learner', '算法探索者', 'cpp', 'light', 0, 1.0, 0, ?)`
  ).run(now);

  const upsertStage = db.prepare(
    `INSERT OR REPLACE INTO stages (id, title, sort_order) VALUES (?, ?, ?)`
  );
  for (const s of STAGES) {
    upsertStage.run(s.id, s.title, s.sortOrder);
  }

  const upsertLesson = db.prepare(
    `INSERT OR REPLACE INTO lessons (id, stage_id, title, is_optional, doc_markdown_path, prerequisite_ids)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const upsertPreset = db.prepare(
    `INSERT OR REPLACE INTO visualization_presets (id, lesson_id, renderer_type, default_input, edge_cases, code_templates)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const upsertExercise = db.prepare(
    `INSERT OR REPLACE INTO exercises (id, lesson_id, type, prompt_payload, answer_spec, explanation)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  for (const l of LESSONS) {
    upsertLesson.run(
      l.id,
      l.stageId,
      l.title,
      l.isOptional ? 1 : 0,
      `lessons/${l.id}/guide.md`,
      JSON.stringify(l.prerequisites)
    );
    upsertPreset.run(
      `preset_${l.id}`,
      l.id,
      l.stageId,
      JSON.stringify(l.presets[0]?.input ?? {}),
      JSON.stringify(l.presets.filter((p) => p.isEdgeCase)),
      JSON.stringify({})
    );
    for (const ex of l.exercises) {
      upsertExercise.run(
        ex.id,
        l.id,
        ex.type,
        JSON.stringify({ title: ex.title, prompt: ex.prompt }),
        JSON.stringify({
          expectedTargetId: ex.expectedTargetId,
          acceptedAnswers: ex.acceptedAnswers,
          correctOptionId: ex.correctOptionId,
        }),
        ex.explanation
      );
    }
  }
}

export function getDbPath(): string {
  return dbPath;
}
