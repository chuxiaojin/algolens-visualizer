import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { LESSONS, executeLessonTracer } from '../src/engine/tracers/index';

const lessonsRoot = path.resolve(process.cwd(), 'lessons');
fs.mkdirSync(lessonsRoot, { recursive: true });

for (const lesson of LESSONS) {
  const dir = path.join(lessonsRoot, lesson.id);
  const codeDir = path.join(dir, 'code');
  fs.mkdirSync(codeDir, { recursive: true });

  const trace = executeLessonTracer(lesson.id);

  const yamlPayload = {
    id: lesson.id,
    stage: lesson.stageId,
    title: lesson.title,
    chapterTag: lesson.chapterTag,
    isOptional: lesson.isOptional,
    prerequisites: lesson.prerequisites,
    defaultLanguage: 'cpp',
    supportsMemoryView: lesson.supportsMemoryView,
    presets: lesson.presets,
    controls: lesson.controls,
    faultToggles: lesson.faultToggles,
  };

  fs.writeFileSync(path.join(dir, 'lesson.yaml'), YAML.stringify(yamlPayload), 'utf-8');

  const guideMd = [
    `# ${lesson.title}`,
    '',
    `> **参考章节**：${lesson.chapterTag}${lesson.isOptional ? '（选学/进阶视角）' : ''}`,
    '',
    `## 核心直觉`,
    lesson.summary,
    '',
    `## 初学者高频易错点`,
    ...lesson.commonPitfalls.map((p, idx) => `${idx + 1}. ${p}`),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(dir, 'guide.md'), guideMd, 'utf-8');

  fs.writeFileSync(path.join(codeDir, 'solution.cpp'), trace.codeTemplates.cpp, 'utf-8');
  fs.writeFileSync(path.join(codeDir, 'solution.py'), trace.codeTemplates.python, 'utf-8');
  fs.writeFileSync(path.join(codeDir, 'solution.java'), trace.codeTemplates.java, 'utf-8');
  fs.writeFileSync(path.join(codeDir, 'solution.js'), trace.codeTemplates.javascript, 'utf-8');
  fs.writeFileSync(path.join(dir, 'exercises.json'), JSON.stringify(lesson.exercises, null, 2), 'utf-8');
}

console.log(`Synced ${LESSONS.length} lesson packages into ${lessonsRoot}`);
