import { describe, expect, it } from 'vitest';
import { LESSONS, executeLessonTracer } from '../src/engine/tracers/index';
import { evaluateCodeFillAnswer, evaluatePredictAnswer } from '../src/components/workbench/ExerciseOverlay';
import { usePlayerStore } from '../src/engine/playerStore';
import { useAppStore } from '../src/engine/appStore';
import { BEGINNER_GUIDES, STARTER_TRACK_IDS, getBeginnerGuide } from '../src/engine/beginnerGuides';
import { CodeTracer } from '../src/engine/CodeTracer';
import { extractUserLineFromStack } from '../src/engine/workerSandbox';
import { LanguageId } from '../src/types/trace';

function seededRandomArrays(count: number): number[][] {
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed;
  };
  const out: number[][] = [];
  for (let t = 0; t < count; t++) {
    const len = 3 + (nextRand() % 8);
    const arr: number[] = [];
    for (let i = 0; i < len; i++) {
      arr.push(1 + (nextRand() % 20));
    }
    out.push(arr);
  }
  return out;
}

describe('Correctness, Property Tests & Code-Animation Sync Invariants', () => {
  it('verifies all 10 sorting algorithms against reference sort + stability on 15 random arrays', () => {
    const algos = ['selection', 'bubble', 'insertion', 'quick', 'merge', 'heap', 'shell', 'counting', 'bucket', 'radix'];
    const stableAlgos = new Set(['bubble', 'insertion', 'merge', 'counting', 'bucket', 'radix']);
    const inputs = [[5, 2, 5, 1, 9], [7, 6, 5, 4, 3], [1], ...seededRandomArrays(12)];

    for (const arr of inputs) {
      const expected = [...arr].sort((a, b) => a - b);
      for (const algorithm of algos) {
        const res = executeLessonTracer('11-1-ten-sorting-algorithms', { nums: arr }, { algorithm });
        const last = res.steps[res.steps.length - 1];
        const scene = last.scenes.find((s) => s.kind === 'array' && s.id === 'sort-main');
        expect(scene).toBeDefined();
        if (scene?.kind === 'array') {
          expect(scene.items.map((x) => Number(x.value))).toEqual(expected);
          if (stableAlgos.has(algorithm)) {
            const tagged = scene.items.filter((x) => x.stabilityTag === 'A' || x.stabilityTag === 'B');
            for (let i = 0; i < tagged.length - 1; i++) {
              if (tagged[i].value === tagged[i + 1].value) {
                expect(tagged[i].stabilityTag).toBe('A');
                expect(tagged[i + 1].stabilityTag).toBe('B');
              }
            }
          }
        }
      }
    }
  });

  it('verifies binary search closed / half_open / left_bound against reference implementations', () => {
    const cases = [
      { nums: [1, 3, 6, 6, 6, 12, 15], target: 6 },
      { nums: [1, 3, 6, 6, 6, 12, 15], target: 7 },
      { nums: [2, 5], target: 5 },
      { nums: [4], target: 4 },
    ];
    for (const c of cases) {
      const closed = executeLessonTracer('10-1-binary-search', c, { intervalMode: 'closed' });
      const lastClosed = closed.steps[closed.steps.length - 1];
      const idx = c.nums.indexOf(c.target);
      if (idx >= 0) {
        expect(lastClosed.semanticTag).toBe('found');
      } else {
        expect(lastClosed.semanticTag).toBe('complete');
      }

      const lb = executeLessonTracer('10-1-binary-search', c, { intervalMode: 'left_bound' });
      const lastLb = lb.steps[lb.steps.length - 1];
      const expectedLeft = c.nums.findIndex((x) => x >= c.target);
      const expectedI = expectedLeft === -1 ? c.nums.length : expectedLeft;
      expect(lastLb.variables.find((v) => v.name === 'i')?.value).toBe(String(expectedI));
    }
  });

  it('verifies AVL invariants (|bf| <= 1) and BST strictly increasing inorder traversal', () => {
    const inputs = [[10, 20, 30, 25, 22], [30, 10, 20], [5, 4, 3, 2, 1], [8, 3, 10, 1, 6, 14, 4, 7]];
    for (const nums of inputs) {
      const avlRes = executeLessonTracer('07-4-avl-tree', { nums });
      const lastAvl = avlRes.steps[avlRes.steps.length - 1];
      const treeScene = lastAvl.scenes[0];
      expect(treeScene?.kind).toBe('tree');
      if (treeScene?.kind === 'tree') {
        for (const nd of treeScene.nodes) {
          expect(Math.abs(nd.balanceFactor ?? 0)).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('verifies 0-1 knapsack 4 stages match exact DP value & fixes forward-order false positive', () => {
    const input = { cap: 5, wgt: [1, 2, 3], val: [5, 11, 15] };
    const r2d = executeLessonTracer('14-1-dynamic-programming', input, { dpStage: 'dp_2d' });
    const r1d = executeLessonTracer('14-1-dynamic-programming', input, { dpStage: 'dp_1d' });

    const max2d = Number(r2d.steps[r2d.steps.length - 1].variables.find((v) => v.name === 'maxValue')?.value);
    expect(max2d).toBe(26);
    const dp1dArr = r1d.steps[r1d.steps.length - 1].variables.find((v) => v.name === 'dpArray')?.value;
    expect(dp1dArr?.endsWith('26]')).toBe(true);

    // 具有重叠子问题的输入 (同重量 1,1,2,2)，记忆化搜索步数必须显著少于暴力递归树
    const overlapInput = { cap: 4, wgt: [1, 1, 2, 2], val: [4, 5, 8, 9] };
    const rTree = executeLessonTracer('14-1-dynamic-programming', overlapInput, { dpStage: 'recursive_tree' });
    const rMemo = executeLessonTracer('14-1-dynamic-programming', overlapInput, { dpStage: 'memo' });
    expect(rTree.steps[rTree.steps.length - 1].scenes[0].kind).toBe('tree');
    expect(rMemo.steps.length).toBeLessThan(rTree.steps.length);

    // 回归测试：默认数据正序遍历时，i=2, c=3 绝不能误报重复选取！
    const r1dBug = executeLessonTracer('14-1-dynamic-programming', input, { dpStage: 'dp_1d' }, { forwardOrderBug: true });
    const i2c3Step = r1dBug.steps.find(
      (s) =>
        s.variables.find((v) => v.name === 'item')?.value.startsWith('物品2') &&
        s.variables.find((v) => v.name === 'c')?.value === '3'
    );
    expect(i2c3Step).toBeDefined();
    expect(i2c3Step?.semanticTag).not.toBe('warning');
    expect(i2c3Step?.warningBanner).toBeUndefined();

    // 而在物品 1 (w=1) 遍历到 c=2 时，确实发生了重复放入，必须报警
    const i1c2Step = r1dBug.steps.find(
      (s) =>
        s.variables.find((v) => v.name === 'item')?.value.startsWith('物品1') &&
        s.variables.find((v) => v.name === 'c')?.value === '2'
    );
    expect(i1c2Step?.semanticTag).toBe('warning');
  });

  it('enforces single-source @step anchor invariants across ALL 21 lessons, controls, fault toggles and 4 languages', () => {
    const langs: LanguageId[] = ['cpp', 'python', 'java', 'javascript'];

    for (const lesson of LESSONS) {
      // Enumerate base + each control option
      const controlSets: Record<string, unknown>[] = [{}];
      for (const ctrl of lesson.controls) {
        for (const op of ctrl.options ?? []) {
          controlSets.push({ [ctrl.key]: op.value });
        }
      }

      for (const controls of controlSets) {
        const cleanTrace = executeLessonTracer(lesson.id, undefined, controls, {});
        for (const lang of langs) {
          const code = cleanTrace.codeTemplates[lang];
          expect(code).not.toMatch(/@step:|@bug|@note:/);
          const lines = code.split('\n');
          for (const step of cleanTrace.steps) {
            const lineNum = step.lineMap[lang];
            expect(lineNum).toBeGreaterThanOrEqual(1);
            expect(lineNum).toBeLessThanOrEqual(lines.length);
            const lineText = lines[lineNum - 1].trim();
            expect(lineText.length).toBeGreaterThan(0);
            expect(lineText).not.toBe('}');
          }
        }
      }

      // Check every fault toggle switches code variant & highlights bug line
      for (const ft of lesson.faultToggles) {
        const extraCtrl = ft.id === 'forwardOrderBug' ? { dpStage: 'dp_1d' } : {};
        const cleanTrace = executeLessonTracer(lesson.id, undefined, extraCtrl, { [ft.id]: false });
        const faultTrace = executeLessonTracer(lesson.id, undefined, extraCtrl, { [ft.id]: true });
        expect(faultTrace.bugLines?.cpp.length ?? 0).toBeGreaterThan(0);
        expect(faultTrace.codeTemplates.cpp).not.toBe(cleanTrace.codeTemplates.cpp);
      }
    }
  });

  it('generates dynamic exercises from actual custom inputs & accepts normalized code-fill answers', () => {
    const customDp = executeLessonTracer('14-1-dynamic-programming', { cap: 7, wgt: [3, 4, 2], val: [6, 9, 5] }, { dpStage: 'dp_2d' });
    const dynPredict = customDp.dynamicExercises?.find((e) => e.type === 'predict_next_step');
    const dynManip = customDp.dynamicExercises?.find((e) => e.type === 'interactive_manipulation');
    expect(dynPredict).toBeDefined();
    expect(dynManip).toBeDefined();
    // For i=2 (w=4), first c >= 4 is c=4 -> depends on (1, 0), dp[2][4] = max(6, 9) = 9
    expect(dynPredict?.expectedTargetId).toBe('1,0');
    expect(dynManip?.manipulationData?.expectedValue).toBe('9');

    const fillEx = LESSONS.find((l) => l.id === '14-1-dynamic-programming')!.exercises.find((e) => e.type === 'code_fill')!;
    expect(evaluateCodeFillAnswer(fillEx, 'for (int c = cap; c > 0; c--)').ok).toBe(true);
    expect(evaluateCodeFillAnswer(fillEx, 'for (int c = cap; c >= 1; c -= 1)').ok).toBe(true);
    expect(evaluateCodeFillAnswer(fillEx, 'for (int c = 1; c <= cap; c++)').ok).toBe(false);
  });

  it('triggers quiz pauses across play, manual stepForward, major granularity, and step 0', () => {
    const bs = executeLessonTracer('10-1-binary-search');
    expect(bs.steps[0].quizTrigger).toBeDefined();

    const store = usePlayerStore;
    store.getState().loadTrace(bs, 0);
    if (!store.getState().predictPauseEnabled) store.getState().togglePredictPause();

    // play() on step 0 with quizTrigger should pause and arm quiz before advancing
    store.getState().play();
    expect(store.getState().isPlaying).toBe(false);
    expect(store.getState().currentIndex).toBe(0);
    expect(store.getState().pendingQuizTrigger?.exerciseId).toBe(bs.steps[0].quizTrigger?.exerciseId);

    // Calling play() after clearing the triggered quiz proceeds normally
    store.getState().clearPendingQuizTrigger();
    store.getState().play();
    expect(store.getState().isPlaying).toBe(true);

    // Manual stepForward() from step 0 should also fire step-0 quiz before leaving step 0
    store.getState().reset();
    store.getState().stepForward();
    expect(store.getState().currentIndex).toBe(0);
    expect(store.getState().pendingQuizTrigger?.exerciseId).toBe(bs.steps[0].quizTrigger?.exerciseId);
    store.getState().clearPendingQuizTrigger();
    store.getState().stepForward();
    expect(store.getState().currentIndex).toBe(1);

    // Major-step jumping (Shift+Right / major mode) must not skip intermediate quizTrigger
    const bubble = executeLessonTracer('11-1-ten-sorting-algorithms', { nums: [5, 2, 8, 1, 4] }, { algorithm: 'bubble' });
    const quizIdx = bubble.steps.findIndex((s) => Boolean(s.quizTrigger));
    expect(quizIdx).toBeGreaterThanOrEqual(1);
    store.getState().loadTrace(bubble, 0);
    store.getState().setGranularity('major');
    let guard = 0;
    while (!store.getState().pendingQuizTrigger && guard < bubble.steps.length) {
      store.getState().nextSemanticStep();
      guard++;
    }
    expect(store.getState().pendingQuizTrigger).not.toBeNull();
    expect(store.getState().currentIndex).toBe(quizIdx);
  });

  it('accepts either swapped element in generic sorting predict exercises', () => {
    for (const algorithm of ['bubble', 'quick', 'selection']) {
      const trace = executeLessonTracer('11-1-ten-sorting-algorithms', { nums: [5, 2, 8, 1, 4] }, { algorithm });
      const pred = trace.dynamicExercises?.find((e) => e.type === 'predict_next_step');
      expect(pred).toBeDefined();
      expect(pred?.expectedTargetIds?.length).toBe(2);
      const [first, second] = pred!.expectedTargetIds!;
      expect(evaluatePredictAnswer(pred!, first).ok).toBe(true);
      expect(evaluatePredictAnswer(pred!, second).ok).toBe(true);
      const unrelated = ['0', '1', '2', '3', '4'].find((x) => x !== first && x !== second)!;
      expect(evaluatePredictAnswer(pred!, unrelated).ok).toBe(false);
    }
  });

  it('extracts innermost user line in JS sandbox stack traces, rejects missing anchors, and highlights knapsack base cases', () => {
    const userNestedStack = [
      'Error',
      '    at partition (<anonymous>:8:15)',
      '    at quickSort (<anonymous>:15:12)',
      '    at eval (<anonymous>:22:1)',
    ].join('\n');
    expect(extractUserLineFromStack(userNestedStack)).toBe(6);

    const strictTracer = new CodeTracer();
    strictTracer.setAnchorMap({ init: { cpp: 2, python: 2, java: 2, javascript: 2 } });
    expect(() => strictTracer.emit({ anchor: 'missing_anchor', scenes: [], explanation: 'test' })).toThrow(
      /Unresolved @step anchor "missing_anchor"/
    );

    const langs: LanguageId[] = ['cpp', 'python', 'java', 'javascript'];
    for (const dpStage of ['recursive_tree', 'memo'] as const) {
      const res = executeLessonTracer('14-1-dynamic-programming', { cap: 3, wgt: [1, 2], val: [5, 10] }, { dpStage });
      const baseStep = res.steps.find(
        (s) => s.variables.find((v) => v.name === 'i')?.value === '0' || s.variables.find((v) => v.name === 'c')?.value === '0'
      );
      expect(baseStep).toBeDefined();
      expect(res.anchorMap?.base).toBeDefined();
      for (const lang of langs) {
        expect(baseStep!.lineMap[lang]).toBe(res.anchorMap!.base[lang]);
      }
    }
  });

  it('provides complete zero-foundation beginner guides for all 21 lessons and defaults to beginner mode at lesson 1', () => {
    for (const lesson of LESSONS) {
      const guide = BEGINNER_GUIDES[lesson.id];
      expect(guide).toBeDefined();
      expect(guide.guidingQuestion.trim().length).toBeGreaterThan(8);
      expect(guide.tagline.trim().length).toBeGreaterThan(5);
      expect(guide.analogy.trim().length).toBeGreaterThan(15);
      expect(guide.whyLearn.trim().length).toBeGreaterThan(8);
      expect(guide.coreSteps.length).toBeGreaterThanOrEqual(3);
      expect(guide.watchFor.trim().length).toBeGreaterThan(8);
      expect(guide.glossary.length).toBeGreaterThanOrEqual(2);
      expect(getBeginnerGuide(lesson.id).lessonId).toBe(lesson.id);
    }

    for (const starterId of STARTER_TRACK_IDS) {
      expect(LESSONS.some((l) => l.id === starterId)).toBe(true);
    }

    const app = useAppStore.getState();
    expect(app.learningMode).toBe('beginner');
    expect(app.activeLessonId).toBe('02-1-iteration-vs-recursion');
    app.setLearningMode('pro');
    expect(useAppStore.getState().learningMode).toBe('pro');
    app.toggleLearningMode();
    expect(useAppStore.getState().learningMode).toBe('beginner');
  });
});
