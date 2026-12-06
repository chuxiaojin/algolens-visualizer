import { StepSnapshot } from '../types/trace';

/**
 * 不可变步骤序列时间轴存储：
 * 单次运行上限 3,000 步，直接持有全量只读快照以支持 O(1) 双向步进与时间轴拖拽定位，
 * 并预建关键语义事件索引用于进度条标记与 Shift+←/→ 跳转。
 */
export class SnapshotTimelineStore {
  private steps: StepSnapshot[] = [];

  constructor(steps: StepSnapshot[] = []) {
    this.load(steps);
  }

  public load(steps: StepSnapshot[]): void {
    this.steps = steps;
  }

  public get length(): number {
    return this.steps.length;
  }

  public getStep(index: number): StepSnapshot | undefined {
    if (index < 0 || index >= this.steps.length) return undefined;
    return this.steps[index];
  }

  public getAllSteps(): StepSnapshot[] {
    return this.steps;
  }

  public getSemanticMarkers(): { stepIndex: number; tag: string; label: string }[] {
    const markers: { stepIndex: number; tag: string; label: string }[] = [];
    for (let i = 0; i < this.steps.length; i++) {
      const s = this.steps[i];
      if (!s.isMajorStep) continue;
      if (
        s.semanticTag === 'swap' ||
        s.semanticTag === 'rehash' ||
        s.semanticTag === 'rotate' ||
        s.semanticTag === 'prune' ||
        s.semanticTag === 'found' ||
        s.semanticTag === 'warning' ||
        s.semanticTag === 'dp_fill'
      ) {
        markers.push({
          stepIndex: i,
          tag: s.semanticTag,
          label: s.explanation.slice(0, 28),
        });
      }
    }
    return markers;
  }
}
