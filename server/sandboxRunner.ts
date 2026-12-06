import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { StepSnapshot } from '../src/types/trace';

export interface SandboxRunResponse {
  ok: boolean;
  steps: StepSnapshot[];
  error?: string;
  terminatedByWatchdog?: boolean;
  compileLogs?: string;
}

const FALLBACK_VCVARS = [
  'C:\\Program Files\\Microsoft Visual Studio\\2022\\Community\\VC\\Auxiliary\\Build\\vcvars64.bat',
  'C:\\Program Files\\Microsoft Visual Studio\\2022\\Professional\\VC\\Auxiliary\\Build\\vcvars64.bat',
  'C:\\Program Files\\Microsoft Visual Studio\\2022\\Enterprise\\VC\\Auxiliary\\Build\\vcvars64.bat',
  'C:\\Program Files (x86)\\Microsoft Visual Studio\\2022\\BuildTools\\VC\\Auxiliary\\Build\\vcvars64.bat',
];

let cachedVcvarsPath: string | null | undefined;

export function discoverVcvars64(): string | null {
  if (cachedVcvarsPath !== undefined) return cachedVcvarsPath;
  const vswhere = `${process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)'}\\Microsoft Visual Studio\\Installer\\vswhere.exe`;
  if (fs.existsSync(vswhere)) {
    try {
      const installDir = execFileSync(
        vswhere,
        ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath'],
        { encoding: 'utf-8', timeout: 4000, windowsHide: true }
      )
        .trim()
        .split(/\r?\n/)[0];
      if (installDir) {
        const candidate = path.join(installDir, 'VC', 'Auxiliary', 'Build', 'vcvars64.bat');
        if (fs.existsSync(candidate)) {
          cachedVcvarsPath = candidate;
          return candidate;
        }
      }
    } catch {
      // fallback below
    }
  }
  for (const p of FALLBACK_VCVARS) {
    if (fs.existsSync(p)) {
      cachedVcvarsPath = p;
      return p;
    }
  }
  cachedVcvarsPath = null;
  return null;
}

function buildMinimalSandboxEnv(tmpDir: string): NodeJS.ProcessEnv {
  return {
    SystemRoot: process.env.SystemRoot || 'C:\\Windows',
    WinDir: process.env.WinDir || 'C:\\Windows',
    COMSPEC: process.env.COMSPEC || 'C:\\Windows\\System32\\cmd.exe',
    PATH: process.env.PATH || '',
    TEMP: tmpDir,
    TMP: tmpDir,
  };
}

function runProcessWithLimits(
  command: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  timeoutMs = 2000,
  maxBytes = 2 * 1024 * 1024
): Promise<{ code: number | null; stdout: string; stderr: string; timedOut: boolean }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let bytes = 0;
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill('SIGKILL');
      } catch {
        // ignore
      }
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes <= maxBytes) stdout += chunk.toString('utf-8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes <= maxBytes) stderr += chunk.toString('utf-8');
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: err.message, timedOut });
    });
  });
}

function parseStreamingNdjson(stdout: string): {
  steps: StepSnapshot[];
  truncated: boolean;
  runtimeError?: string;
} {
  const rawSteps: any[] = [];
  let truncated = false;
  let runtimeError: string | undefined;

  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    try {
      const obj = JSON.parse(trimmed);
      if (obj.type === 'step') {
        rawSteps.push(obj);
      } else if (obj.type === 'truncated') {
        truncated = true;
      } else if (obj.type === 'error') {
        runtimeError = String(obj.error || '运行时异常');
      }
    } catch {
      // ignore partial last line if killed mid-write
    }
  }

  let prevVars: Record<string, string> = {};
  const converted: StepSnapshot[] = rawSteps.map((s, idx) => {
    const vars = Array.isArray(s.vars)
      ? s.vars.map((v: { name: string; value: string }) => {
          const prev = prevVars[v.name];
          return {
            name: v.name,
            value: v.value,
            prevValue: prev,
            changed: prev !== undefined && prev !== v.value,
          };
        })
      : [];
    prevVars = {};
    for (const w of vars) prevVars[w.name] = w.value;

    const lineNum = Number(s.line ?? 1);
    const arr = Array.isArray(s.array) ? s.array : [];
    const ptrs = Array.isArray(s.pointers) ? s.pointers : [];
    const stack = Array.isArray(s.callStack)
      ? s.callStack.map((f: any) => ({
          id: String(f.id || 'f'),
          fnName: String(f.fnName || 'fn'),
          args: String(f.args || ''),
          locals: [],
          status: f.status === 'waiting' ? 'waiting' : 'running',
        }))
      : [];

    return {
      stepId: idx,
      semanticTag: s.tag === 'swap' ? 'swap' : s.tag === 'compare' ? 'compare' : s.tag === 'warning' ? 'warning' : 'step',
      isMajorStep: s.tag !== 'step',
      lineMap: { cpp: lineNum, python: lineNum, java: lineNum, javascript: lineNum },
      variables: vars,
      callStack: stack,
      scenes: arr.length
        ? [
            {
              id: 'sandbox-array',
              title: '本地运行态数组视图',
              kind: 'array',
              displayMode: 'dual',
              items: arr.map((v: number | string, i: number) => ({
                id: `sb_${i}`,
                value: v,
                state: s.tag === 'warning' ? 'conflict' : s.tag === 'swap' ? 'swap' : s.tag === 'compare' ? 'compare' : 'default',
              })),
              pointers: ptrs.map((p: { name: string; index: number }) => ({
                name: p.name,
                index: p.index,
                color: 'pivot',
              })),
            },
          ]
        : [],
      metrics: {
        comparisons: Number(s.comparisons ?? 0),
        swapsOrWrites: Number(s.swaps ?? 0),
        auxSpaceUnits: Math.max(1, stack.length),
      },
      explanation: String(s.explanation || `执行第 ${lineNum} 行`),
      warningBanner: s.warning ? String(s.warning) : undefined,
    };
  });

  return { steps: converted, truncated, runtimeError };
}

export async function runSandboxCode(
  language: 'cpp' | 'python',
  code: string
): Promise<SandboxRunResponse> {
  const root = process.cwd();
  const workDir = path.join(root, '_work');
  const tmpDir = path.join(workDir, 'tmp');
  const sandboxBuildDir = path.join(workDir, 'build', 'sandbox');
  fs.mkdirSync(tmpDir, { recursive: true });
  fs.mkdirSync(sandboxBuildDir, { recursive: true });

  const sandboxEnv = buildMinimalSandboxEnv(tmpDir);

  if (language === 'python') {
    const id = `py_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const userPy = path.join(sandboxBuildDir, `${id}.py`);
    const runnerPy = path.join(root, 'python_sandbox', 'algolens_tracer.py');
    fs.writeFileSync(userPy, code, 'utf-8');

    try {
      const res = await runProcessWithLimits('python', [runnerPy, userPy], sandboxBuildDir, sandboxEnv, 2000);
      const parsed = parseStreamingNdjson(res.stdout);
      const tailSteps = parsed.steps.length > 50 && (res.timedOut || parsed.truncated)
        ? parsed.steps.slice(-50)
        : parsed.steps;

      if (res.timedOut) {
        return {
          ok: false,
          steps: tailSteps,
          terminatedByWatchdog: true,
          error: `Python 执行超时（> 2000ms）被看门狗终止，已保留超时前最后 ${tailSteps.length} 步运行现场。`,
        };
      }
      return {
        ok: !parsed.runtimeError && !parsed.truncated,
        steps: tailSteps,
        terminatedByWatchdog: parsed.truncated,
        error: parsed.truncated
          ? `检测到步数超过 3,000 步上限，已截取末尾 ${tailSteps.length} 步现场！`
          : parsed.runtimeError,
      };
    } catch (err) {
      return { ok: false, steps: [], error: `Python 运行失败: ${(err as Error).message}` };
    } finally {
      try { fs.unlinkSync(userPy); } catch { /* ignore */ }
    }
  }

  const vcvarsPath = discoverVcvars64();
  if (!vcvarsPath) {
    return {
      ok: false,
      steps: [],
      error: '未通过 vswhere.exe 或默认安装路径发现 Visual Studio C++ x64 工具链。',
    };
  }

  const id = `cpp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const srcPath = path.join(sandboxBuildDir, `${id}.cpp`);
  const objPath = path.join(sandboxBuildDir, `${id}.obj`);
  const exePath = path.join(sandboxBuildDir, `${id}.exe`);
  const batPath = path.join(sandboxBuildDir, `${id}_build.bat`);
  const cppSandboxInc = path.join(root, 'cpp_sandbox');

  const wrappedSource = code.includes('algolens_tracer.hpp')
    ? code
    : `#include <vector>\n#include <iostream>\n#include <algorithm>\n#include "algolens_tracer.hpp"\nusing namespace std;\n${code}`;

  fs.writeFileSync(srcPath, wrappedSource, 'utf-8');
  const batContent = [
    '@echo off',
    `call "${vcvarsPath}" >nul 2>&1`,
    'if errorlevel 1 exit /b 1',
    `cl.exe /nologo /std:c++20 /EHsc /utf-8 /I "${cppSandboxInc}" /Fo"${objPath}" /Fe"${exePath}" "${srcPath}"`,
  ].join('\r\n');
  fs.writeFileSync(batPath, batContent, 'utf-8');

  try {
    const compileEnv = { ...process.env, TEMP: tmpDir, TMP: tmpDir };
    const compileRes = await runProcessWithLimits('cmd.exe', ['/c', batPath], sandboxBuildDir, compileEnv, 25000);
    if (compileRes.code !== 0 || !fs.existsSync(exePath)) {
      return {
        ok: false,
        steps: [],
        compileLogs: compileRes.stdout + '\n' + compileRes.stderr,
        error: `C++ 编译失败：\n${(compileRes.stdout || compileRes.stderr).trim()}`,
      };
    }

    const runRes = await runProcessWithLimits(exePath, [], sandboxBuildDir, sandboxEnv, 2000);
    const parsed = parseStreamingNdjson(runRes.stdout);
    const tailSteps = parsed.steps.length > 50 && (runRes.timedOut || parsed.truncated)
      ? parsed.steps.slice(-50)
      : parsed.steps;

    if (runRes.timedOut) {
      return {
        ok: false,
        steps: tailSteps,
        terminatedByWatchdog: true,
        error: `C++ 执行超时（> 2000ms）被看门狗终止，已保留超时前最后 ${tailSteps.length} 步运行现场！`,
      };
    }

    return {
      ok: !parsed.truncated,
      steps: tailSteps,
      terminatedByWatchdog: parsed.truncated,
      error: parsed.truncated
        ? `检测到步数超限（> 3,000 步，疑似死循环），已截取末尾 ${tailSteps.length} 步现场定位问题！`
        : undefined,
    };
  } catch (err) {
    return { ok: false, steps: [], error: `C++ 执行异常: ${(err as Error).message}` };
  } finally {
    for (const f of [srcPath, objPath, exePath, batPath]) {
      try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }
}
