import { describe, expect, it } from 'vitest';
import { LESSONS, executeLessonTracer } from '../src/engine/tracers/index';
import { SnapshotTimelineStore } from '../src/engine/snapshotStore';
import { runComplexityExperiment } from '../src/engine/complexityRunner';

describe('AlgoLens Core Engine & All 21 Lessons', () => {
  it('executes all 21 lessons with valid snapshots and 4-language templates', () => {
    expect(LESSONS.length).toBe(21);
    for (const lesson of LESSONS) {
      const res = executeLessonTracer(lesson.id);
      expect(res.steps.length).toBeGreaterThan(0);
      expect(res.codeTemplates.cpp.trim().length).toBeGreaterThan(10);
      expect(res.codeTemplates.python.trim().length).toBeGreaterThan(10);
      expect(res.codeTemplates.java.trim().length).toBeGreaterThan(10);
      expect(res.codeTemplates.javascript.trim().length).toBeGreaterThan(10);
    }
  });

  it('supports O(1) bidirectional time-travel in SnapshotTimelineStore', () => {
    const trace = executeLessonTracer('14-1-dynamic-programming');
    const store = new SnapshotTimelineStore(trace.steps);
    expect(store.length).toBe(trace.steps.length);
    const last = store.getStep(store.length - 1);
    const first = store.getStep(0);
    expect(last?.stepId).toBe(store.length - 1);
    expect(first?.stepId).toBe(0);
  });

  it('triggers destructive experiment warnings accurately', () => {
    const dpBug = executeLessonTracer(
      '14-1-dynamic-programming',
      { cap: 5, wgt: [1, 2, 3], val: [5, 11, 15] },
      { dpStage: 'dp_1d' },
      { forwardOrderBug: true }
    );
    expect(dpBug.steps.some((s) => s.semanticTag === 'warning' && s.warningBanner?.includes('完全背包'))).toBe(true);

    const bsBug = executeLessonTracer(
      '10-1-binary-search',
      { nums: [2, 5], target: 5 },
      { intervalMode: 'closed' },
      { infiniteLoopBug: true }
    );
    expect(bsBug.steps.some((s) => s.semanticTag === 'warning' && s.warningBanner?.includes('死循环'))).toBe(true);

    const llBug = executeLessonTracer('04-2-linked-list', {}, {}, { wrongPointerOrder: true });
    expect(llBug.steps.some((s) => s.semanticTag === 'warning' && s.warningBanner?.includes('内存泄漏'))).toBe(true);

    const graphBug = executeLessonTracer('09-1-graph-and-traversal', {}, { traversal: 'bfs' }, { disableVisited: true });
    expect(graphBug.steps.some((s) => s.semanticTag === 'warning' && s.warningBanner?.includes('死循环'))).toBe(true);
  });

  it('runs all 10 sorting algorithms with strict output verification', () => {
    const algos = ['selection', 'bubble', 'insertion', 'quick', 'merge', 'heap', 'shell', 'counting', 'bucket', 'radix'];
    for (const algorithm of algos) {
      const res = executeLessonTracer('11-1-ten-sorting-algorithms', { nums: [5, 2, 5, 1, 9, 3] }, { algorithm });
      expect(res.steps.length).toBeGreaterThan(1);
      const last = res.steps[res.steps.length - 1];
      const arrScene = last.scenes.find((sc) => sc.kind === 'array' && sc.id === 'sort-main');
      expect(arrScene).toBeDefined();
      expect(arrScene?.kind).toBe('array');
      if (arrScene?.kind === 'array') {
        expect(arrScene.items.map((x) => Number(x.value))).toEqual([1, 2, 3, 5, 5, 9]);
      }
    }
  });

  it('measures complexity runner accurately for O(log n) vs O(n)', () => {
    const bin = runComplexityExperiment('binary_search', 2000, 'sorted');
    const lin = runComplexityExperiment('linear_search', 2000, 'reversed');
    expect(bin.comparisons).toBeLessThan(30);
    expect(lin.comparisons).toBe(2000);
  });
});
