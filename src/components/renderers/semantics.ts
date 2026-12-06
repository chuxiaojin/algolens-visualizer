import { SemanticState } from '../../types/trace';

export interface SemanticStyleSpec {
  bg: string;
  border: string;
  text: string;
  borderStyle: 'solid' | 'dashed';
  borderWidth: number;
  badgeText?: string;
  opacity?: number;
}

export const SEMANTIC_STYLE_MAP: Record<SemanticState, SemanticStyleSpec> = {
  default: {
    bg: 'var(--sem-default-bg)',
    border: 'var(--sem-default-border)',
    text: 'var(--sem-default-text)',
    borderStyle: 'solid',
    borderWidth: 1.5,
  },
  compare: {
    bg: 'var(--sem-compare-bg)',
    border: 'var(--sem-compare-border)',
    text: 'var(--sem-compare-text)',
    borderStyle: 'dashed',
    borderWidth: 2,
    badgeText: 'CMP',
  },
  swap: {
    bg: 'var(--sem-swap-bg)',
    border: 'var(--sem-swap-border)',
    text: 'var(--sem-swap-text)',
    borderStyle: 'solid',
    borderWidth: 2.5,
    badgeText: '⇄',
  },
  done: {
    bg: 'var(--sem-done-bg)',
    border: 'var(--sem-done-border)',
    text: 'var(--sem-done-text)',
    borderStyle: 'solid',
    borderWidth: 2,
    badgeText: '✓',
  },
  pivot: {
    bg: 'var(--sem-pivot-bg)',
    border: 'var(--sem-pivot-border)',
    text: 'var(--sem-pivot-text)',
    borderStyle: 'solid',
    borderWidth: 2.5,
    badgeText: '★',
  },
  conflict: {
    bg: 'var(--sem-conflict-bg)',
    border: 'var(--sem-conflict-border)',
    text: 'var(--sem-conflict-text)',
    borderStyle: 'dashed',
    borderWidth: 2,
    badgeText: '×',
  },
  eliminated: {
    bg: 'var(--sem-eliminated-bg)',
    border: 'var(--sem-eliminated-border)',
    text: 'var(--sem-eliminated-text)',
    borderStyle: 'solid',
    borderWidth: 1,
    opacity: 0.42,
  },
};

export const LEGEND_ITEMS: { state: SemanticState; label: string; symbol: string }[] = [
  { state: 'default', label: '未处理', symbol: '□' },
  { state: 'compare', label: '比较/探测', symbol: 'CMP' },
  { state: 'swap', label: '写入/交换/旋转', symbol: '⇄' },
  { state: 'done', label: '已就绪/命中', symbol: '✓' },
  { state: 'pivot', label: '基准/指针焦点', symbol: '★' },
  { state: 'conflict', label: '剪枝/冲突/警告', symbol: '×' },
  { state: 'eliminated', label: '已淘汰范围', symbol: '░' },
];
