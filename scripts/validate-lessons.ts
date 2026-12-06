import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { LESSONS, executeLessonTracer } from '../src/engine/tracers/index';

const lessonsRoot = path.resolve(process.cwd(), 'lessons');
let errors = 0;

function fail(msg: string) {
  console.error(`[FAIL] ${msg}`);
  errors++;
}

if (!fs.existsSync(lessonsRoot)) {
  fail(`Missing lessons directory at ${lessonsRoot}`);
  process.exit(1);
}

for (const lesson of LESSONS) {
  const dir = path.join(lessonsRoot, lesson.id);
  const yamlPath = path.join(dir, 'lesson.yaml');
  const guidePath = path.join(dir, 'guide.md');
  const exPath = path.join(dir, 'exercises.json');

  if (!fs.existsSync(yamlPath)) {
    fail(`${lesson.id}: missing lesson.yaml`);
    continue;
  }
  const parsed = YAML.parse(fs.readFileSync(yamlPath, 'utf-8')) as Record<string, unknown>;
  if (parsed.id !== lesson.id || parsed.stage !== lesson.stageId) {
    fail(`${lesson.id}: lesson.yaml id/stage mismatch`);
  }
  if (!fs.existsSync(guidePath)) fail(`${lesson.id}: missing guide.md`);
  if (!fs.existsSync(exPath)) fail(`${lesson.id}: missing exercises.json`);

  for (const codeFile of ['solution.cpp', 'solution.py', 'solution.java', 'solution.js']) {
    const p = path.join(dir, 'code', codeFile);
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf-8').trim().length === 0) {
      fail(`${lesson.id}: missing or empty code/${codeFile}`);
    }
  }

  try {
    const res = executeLessonTracer(lesson.id);
    if (res.steps.length === 0) fail(`${lesson.id}: tracer returned 0 steps`);
    for (const lang of ['cpp', 'python', 'java', 'javascript'] as const) {
      if (!res.codeTemplates[lang] || res.codeTemplates[lang].trim().length === 0) {
        fail(`${lesson.id}: empty code template for ${lang}`);
      }
    }
  } catch (err) {
    fail(`${lesson.id}: tracer execution threw ${(err as Error).message}`);
  }
}

if (errors > 0) {
  console.error(`Validation finished with ${errors} error(s).`);
  process.exit(1);
}
console.log(`All ${LESSONS.length} lesson packages & tracers validated successfully!`);
