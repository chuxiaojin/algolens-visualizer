import { LanguageId } from '../types/trace';

export interface ParsedTemplatesResult {
  codeTemplates: Record<LanguageId, string>;
  anchorMap: Record<string, Record<LanguageId, number>>;
  bugLines: Record<LanguageId, number[]>;
  lineAnnotations: Record<LanguageId, Partial<Record<number, string>>>;
}

const MARKER_COMMENT_REGEX = /\s*(?:\/\/|#)\s*(?=[^\r\n]*@(?:step:|bug|note:))([^\r\n]*)$/;

/**
 * 单一权威源码解析器：
 * 从带有 `// @step:tag` 或 `# @step:tag`、`@bug`、`@note:...` 标记的四语言源码中：
 * 1. 自动扫描并生成每种语言的精确 1-based 行号映射 `anchorMap[tag][lang]`
 * 2. 自动收集故障标红行 `bugLines[lang]`
 * 3. 提取行内白话注解 `lineAnnotations[lang][line]`
 * 4. 剥离内部标记，输出干净的展示源码 `codeTemplates[lang]`
 */
export function parseAnchoredTemplates(
  rawTemplates: Record<LanguageId, string>,
  extraNotes?: Record<string, string>
): ParsedTemplatesResult {
  const codeTemplates: Record<LanguageId, string> = {
    cpp: '',
    python: '',
    java: '',
    javascript: '',
  };
  const anchorMap: Record<string, Record<LanguageId, number>> = {};
  const bugLines: Record<LanguageId, number[]> = {
    cpp: [],
    python: [],
    java: [],
    javascript: [],
  };
  const lineAnnotations: Record<LanguageId, Partial<Record<number, string>>> = {
    cpp: {},
    python: {},
    java: {},
    javascript: {},
  };

  for (const lang of ['cpp', 'python', 'java', 'javascript'] as LanguageId[]) {
    const rawLines = (rawTemplates[lang] ?? '').split(/\r?\n/);
    const cleanLines: string[] = [];

    rawLines.forEach((rawLine, zeroIdx) => {
      const lineNum = zeroIdx + 1;
      let line = rawLine;
      const commentMatch = line.match(MARKER_COMMENT_REGEX);

      if (commentMatch) {
        const metaText = commentMatch[1];

        const noteMatch = metaText.match(/@note:([^\r\n@]+)/);
        if (noteMatch) {
          lineAnnotations[lang][lineNum] = noteMatch[1].trim();
        }

        if (/@bug(?:\s|$)/.test(metaText)) {
          bugLines[lang].push(lineNum);
        }

        const stepRegex = /@step:([a-zA-Z0-9_,-]+)/g;
        let sm: RegExpExecArray | null;
        while ((sm = stepRegex.exec(metaText)) !== null) {
          const tags = sm[1]
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
          for (const tag of tags) {
            if (!anchorMap[tag]) {
              anchorMap[tag] = { cpp: 1, python: 1, java: 1, javascript: 1 };
            }
            anchorMap[tag][lang] = lineNum;
            if (!lineAnnotations[lang][lineNum] && extraNotes?.[tag]) {
              lineAnnotations[lang][lineNum] = extraNotes[tag];
            }
          }
        }

        line = line.slice(0, commentMatch.index).replace(/\s+$/, '');
        // 若整行原本只有注释，剥离标记后保留简短可读注释或空行（不留下 @ 标记）
        if (line.trim() === '' && noteMatch) {
          const prefix = lang === 'python' ? '#' : '//';
          const indent = rawLine.match(/^\s*/)?.[0] ?? '';
          line = `${indent}${prefix} ${noteMatch[1].trim()}`;
        }
      }

      cleanLines.push(line);
    });

    codeTemplates[lang] = cleanLines.join('\n');
  }

  return { codeTemplates, anchorMap, bugLines, lineAnnotations };
}
