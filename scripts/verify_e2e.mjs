import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';

const port = 8799;
const baseUrl = `http://127.0.0.1:${port}`;
const root = process.cwd();
const workDir = path.join(root, '_work');

const env = {
  ...process.env,
  PORT: String(port),
  ALGOLENS_ENABLE_LOCAL_NATIVE_SANDBOX: '1',
  TEMP: path.join(workDir, 'tmp'),
  TMP: path.join(workDir, 'tmp'),
};

const server = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server/index.ts'], {
  cwd: root,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForReady() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return await res.json();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error('Server failed to start within timeout');
}

try {
  const health = await waitForReady();
  assert.equal(health.status, 'ok');
  assert.equal(health.lessonsCount, 21);
  console.log('[E2E] Health check passed:', health);

  // 0. Security: Reject untrusted CORS Origin and missing session token
  const evilOriginRes = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(evilOriginRes.status, 403);
  console.log('[E2E] Cross-origin rejection (403) passed.');

  const missingTokenRes = await fetch(`${baseUrl}/api/sandbox/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language: 'python', code: 'x = 1' }),
  });
  assert.equal(missingTokenRes.status, 403);
  console.log('[E2E] Missing session token rejection (403) passed.');

  const sessData = await (await fetch(`${baseUrl}/api/session`)).json();
  assert.ok(sessData.sessionToken && sessData.sessionToken.length >= 16);

  // 1. Curriculum & Lesson detail
  const curr = await (await fetch(`${baseUrl}/api/curriculum`)).json();
  assert.equal(curr.stages.length, 7);
  assert.equal(curr.lessons.length, 21);

  const dpLesson = await (await fetch(`${baseUrl}/api/lessons/14-1-dynamic-programming`)).json();
  assert.equal(dpLesson.lesson.id, '14-1-dynamic-programming');
  assert.ok(dpLesson.guide.includes('0-1'));

  // 2. State, Progress, Bookmarks
  const progRes = await fetch(`${baseUrl}/api/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lessonId: '14-1-dynamic-programming', status: 'in_progress', masteryScore: 60, lastStepIndex: 4 }),
  });
  assert.equal((await progRes.json()).ok, true);

  const bmRes = await fetch(`${baseUrl}/api/bookmarks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lessonId: '14-1-dynamic-programming',
      lessonTitle: '14.1 动态规划',
      stepIndex: 4,
      inputSnapshot: { cap: 5 },
      markdownNote: 'E2E 书签快照测试',
      summaryText: 'dp[2][4]=16',
    }),
  });
  const bmData = await bmRes.json();
  assert.equal(bmData.ok, true);
  const bmId = bmData.bookmark.id;
  const state = await (await fetch(`${baseUrl}/api/state`)).json();
  assert.ok(state.bookmarks.some((b) => b.id === bmId));
  await fetch(`${baseUrl}/api/bookmarks/${bmId}`, { method: 'DELETE' });

  // 3. Rule-based Explain Assistant
  const aiRes = await (
    await fetch(`${baseUrl}/api/ai/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonId: '14-1-dynamic-programming',
        lessonTitle: '14.1 动态规划',
        language: 'cpp',
        question: '为什么一维背包要倒序？',
        step: {
          stepId: 1,
          lineMap: { cpp: 5 },
          variables: [{ name: 'c', value: '3', prevValue: '4', changed: true }],
          callStack: [],
          explanation: '倒序更新 dp[3]',
        },
        codeLineText: 'for (int c = cap; c >= 1; c--)',
      }),
    })
  ).json();
  assert.ok(aiRes.answer.includes('倒序'));
  assert.equal(aiRes.mode, 'rule');
  console.log('[E2E] Explain Assistant check passed.');

  // 4. Python Zero-Instrumentation sys.settrace Sandbox
  const pyRun = await (
    await fetch(`${baseUrl}/api/sandbox/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-algolens-token': sessData.sessionToken,
      },
      body: JSON.stringify({
        language: 'python',
        code: 'nums = [3, 1, 2]\nfor i in range(len(nums) - 1):\n    if nums[i] > nums[i + 1]:\n        nums[i], nums[i + 1] = nums[i + 1], nums[i]',
      }),
    })
  ).json();
  assert.equal(pyRun.ok, true);
  assert.ok(pyRun.steps.length >= 3);
  console.log('[E2E] Python sys.settrace auto-tracing check passed (steps=' + pyRun.steps.length + ').');

  // 5. C++ Sandbox (VS2022 cl.exe compile + run + streaming timeout retention)
  const cppRun = await (
    await fetch(`${baseUrl}/api/sandbox/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-algolens-token': sessData.sessionToken,
      },
      body: JSON.stringify({
        language: 'cpp',
        code: 'int main() { vector<int> a = {4, 2, 7}; AL_WATCH("n", 3); AL_CMP_STEP(1, a, AL_PTRS({"i", 0}), "比较"); AL_SWAP_STEP(2, a, AL_PTRS({"i", 1}), "交换"); return 0; }',
      }),
    })
  ).json();
  if (!cppRun.ok) console.error('[E2E] cppRun failed:', cppRun);
  assert.equal(cppRun.ok, true);
  assert.equal(cppRun.steps.length, 2);
  assert.equal(cppRun.steps[1].metrics.comparisons, 1);
  assert.equal(cppRun.steps[1].metrics.swapsOrWrites, 1);
  console.log('[E2E] C++20 Sandbox compile & real metrics passed.');

  // Streaming timeout test: emit 5 steps then enter pure while(true){} -> timeout retains those 5 steps!
  const cppTimeoutTail = await (
    await fetch(`${baseUrl}/api/sandbox/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-algolens-token': sessData.sessionToken,
      },
      body: JSON.stringify({
        language: 'cpp',
        code: 'int main() { vector<int> a = {1, 2}; for(int k=0;k<5;k++){ AL_STEP(1, a, AL_PTRS({"k", k}), "pre-loop"); } while(true){} return 0; }',
      }),
    })
  ).json();
  assert.equal(cppTimeoutTail.terminatedByWatchdog, true);
  assert.equal(cppTimeoutTail.steps.length, 5);
  console.log('[E2E] C++ Streaming Watchdog timeout retention (5 pre-loop steps) passed.');

  // 6. Frontend static HTML check
  const html = await (await fetch(`${baseUrl}/`)).text();
  assert.ok(html.includes('AlgoLens'));
  console.log('[E2E] Frontend static serving passed.');
  server.kill();
  process.exit(0);
} catch (err) {
  console.error('[E2E] Verification failed:', err);
  server.kill();
  process.exit(1);
}
