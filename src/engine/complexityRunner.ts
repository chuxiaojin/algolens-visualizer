export type ComplexityAlgorithmId =
  | 'linear_search'
  | 'binary_search'
  | 'bubble_sort'
  | 'selection_sort'
  | 'insertion_sort'
  | 'quick_sort'
  | 'merge_sort'
  | 'heap_sort'
  | 'fib_recursive'
  | 'fib_dp';

export type InputDistribution = 'random' | 'sorted' | 'reversed';

export interface ComplexityMetricPoint {
  n: number;
  comparisons: number;
  swapsOrWrites: number;
  totalOps: number;
  peakAuxSpace: number;
  durationMs: number;
}

export interface ComplexityAlgInfo {
  id: ComplexityAlgorithmId;
  name: string;
  timeClass: string;
  spaceClass: string;
  isExponential?: boolean;
  maxN: number;
  color: string;
}

export const COMPLEXITY_ALGORITHMS: ComplexityAlgInfo[] = [
  { id: 'binary_search', name: '二分查找', timeClass: 'O(log n)', spaceClass: 'O(1)', maxN: 5000, color: '#10b981' },
  { id: 'linear_search', name: '线性查找', timeClass: 'O(n)', spaceClass: 'O(1)', maxN: 5000, color: '#3b82f6' },
  { id: 'quick_sort', name: '快速排序', timeClass: 'O(n log n) / 最坏 O(n²)', spaceClass: 'O(log n)', maxN: 2000, color: '#8b5cf6' },
  { id: 'merge_sort', name: '归并排序', timeClass: 'O(n log n)', spaceClass: 'O(n)', maxN: 2000, color: '#06b6d4' },
  { id: 'heap_sort', name: '堆排序', timeClass: 'O(n log n)', spaceClass: 'O(1)', maxN: 2000, color: '#14b8a6' },
  { id: 'insertion_sort', name: '插入排序', timeClass: 'O(n²) / 有序 O(n)', spaceClass: 'O(1)', maxN: 1500, color: '#f59e0b' },
  { id: 'selection_sort', name: '选择排序', timeClass: 'O(n²)', spaceClass: 'O(1)', maxN: 1500, color: '#f97316' },
  { id: 'bubble_sort', name: '冒泡排序', timeClass: 'O(n²)', spaceClass: 'O(1)', maxN: 1500, color: '#ef4444' },
  { id: 'fib_dp', name: '斐波那契 (DP迭代)', timeClass: 'O(n)', spaceClass: 'O(1)', maxN: 5000, color: '#22c55e' },
  { id: 'fib_recursive', name: '斐波那契 (暴力递归)', timeClass: 'O(2ⁿ)', spaceClass: 'O(n)', isExponential: true, maxN: 25, color: '#e11d48' },
];

export function generateInputArray(n: number, dist: InputDistribution): number[] {
  const arr = Array.from({ length: n }, (_, i) => i + 1);
  if (dist === 'sorted') return arr;
  if (dist === 'reversed') return arr.reverse();
  // deterministic Fisher-Yates shuffle
  let seed = n * 2654435761 + 17;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function runComplexityExperiment(
  algId: ComplexityAlgorithmId,
  n: number,
  dist: InputDistribution
): ComplexityMetricPoint {
  const info = COMPLEXITY_ALGORITHMS.find((a) => a.id === algId)!;
  const clampedN = Math.max(1, Math.min(n, info.maxN));
  const t0 = performance.now();
  let comparisons = 0;
  let swapsOrWrites = 0;
  let peakAuxSpace = 1;

  if (algId === 'binary_search') {
    const arr = Array.from({ length: clampedN }, (_, i) => i * 2);
    const target = dist === 'sorted' ? arr[Math.floor(clampedN / 2)] : -1;
    let l = 0;
    let r = arr.length - 1;
    while (l <= r) {
      const m = (l + r) >> 1;
      comparisons += 1;
      if (arr[m] === target) break;
      comparisons += 1;
      if (arr[m] < target) l = m + 1;
      else r = m - 1;
    }
    peakAuxSpace = 3;
  } else if (algId === 'linear_search') {
    const arr = generateInputArray(clampedN, dist);
    const target = dist === 'sorted' ? arr[0] : -1;
    for (let i = 0; i < arr.length; i++) {
      comparisons += 1;
      if (arr[i] === target) break;
    }
    peakAuxSpace = 2;
  } else if (algId === 'bubble_sort') {
    const arr = generateInputArray(clampedN, dist);
    for (let i = arr.length - 1; i > 0; i--) {
      let swapped = false;
      for (let j = 0; j < i; j++) {
        comparisons += 1;
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swapsOrWrites += 3;
          swapped = true;
        }
      }
      if (!swapped) break;
    }
    peakAuxSpace = 1;
  } else if (algId === 'selection_sort') {
    const arr = generateInputArray(clampedN, dist);
    for (let i = 0; i < arr.length - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) {
        comparisons += 1;
        if (arr[j] < arr[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        swapsOrWrites += 3;
      }
    }
    peakAuxSpace = 2;
  } else if (algId === 'insertion_sort') {
    const arr = generateInputArray(clampedN, dist);
    for (let i = 1; i < arr.length; i++) {
      const base = arr[i];
      let j = i - 1;
      while (j >= 0) {
        comparisons += 1;
        if (arr[j] > base) {
          arr[j + 1] = arr[j];
          swapsOrWrites += 1;
          j--;
        } else {
          break;
        }
      }
      arr[j + 1] = base;
      swapsOrWrites += 1;
    }
    peakAuxSpace = 2;
  } else if (algId === 'quick_sort') {
    const arr = generateInputArray(clampedN, dist);
    let maxDepth = 1;
    const qs = (l: number, r: number, depth: number) => {
      if (l >= r) return;
      maxDepth = Math.max(maxDepth, depth);
      const pivot = arr[l];
      let i = l;
      let j = r;
      while (i < j) {
        while (i < j) {
          comparisons += 1;
          if (arr[j] >= pivot) j--;
          else break;
        }
        while (i < j) {
          comparisons += 1;
          if (arr[i] <= pivot) i++;
          else break;
        }
        if (i < j) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
          swapsOrWrites += 3;
        }
      }
      [arr[l], arr[i]] = [arr[i], arr[l]];
      swapsOrWrites += 3;
      qs(l, i - 1, depth + 1);
      qs(i + 1, r, depth + 1);
    };
    qs(0, arr.length - 1, 1);
    peakAuxSpace = maxDepth;
  } else if (algId === 'merge_sort') {
    const arr = generateInputArray(clampedN, dist);
    const tmp = new Array<number>(arr.length);
    const ms = (l: number, r: number) => {
      if (l >= r) return;
      const m = (l + r) >> 1;
      ms(l, m);
      ms(m + 1, r);
      let i = l;
      let j = m + 1;
      let k = 0;
      while (i <= m && j <= r) {
        comparisons += 1;
        if (arr[i] <= arr[j]) tmp[k++] = arr[i++];
        else tmp[k++] = arr[j++];
        swapsOrWrites += 1;
      }
      while (i <= m) {
        tmp[k++] = arr[i++];
        swapsOrWrites += 1;
      }
      while (j <= r) {
        tmp[k++] = arr[j++];
        swapsOrWrites += 1;
      }
      for (let p = 0; p < k; p++) {
        arr[l + p] = tmp[p];
        swapsOrWrites += 1;
      }
    };
    ms(0, arr.length - 1);
    peakAuxSpace = clampedN;
  } else if (algId === 'heap_sort') {
    const arr = generateInputArray(clampedN, dist);
    const siftDown = (len: number, i: number) => {
      while (true) {
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        let largest = i;
        if (l < len) {
          comparisons += 1;
          if (arr[l] > arr[largest]) largest = l;
        }
        if (r < len) {
          comparisons += 1;
          if (arr[r] > arr[largest]) largest = r;
        }
        if (largest === i) break;
        [arr[i], arr[largest]] = [arr[largest], arr[i]];
        swapsOrWrites += 3;
        i = largest;
      }
    };
    for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i--) siftDown(arr.length, i);
    for (let i = arr.length - 1; i > 0; i--) {
      [arr[0], arr[i]] = [arr[i], arr[0]];
      swapsOrWrites += 3;
      siftDown(i, 0);
    }
    peakAuxSpace = 1;
  } else if (algId === 'fib_dp') {
    let a = 0;
    let b = 1;
    for (let i = 2; i <= clampedN; i++) {
      comparisons += 1;
      const c = a + b;
      a = b;
      b = c;
      swapsOrWrites += 1;
    }
    peakAuxSpace = 3;
  } else if (algId === 'fib_recursive') {
    let maxDepth = 1;
    const fib = (k: number, depth: number): number => {
      maxDepth = Math.max(maxDepth, depth);
      comparisons += 1;
      if (k <= 1) return k;
      swapsOrWrites += 1;
      return fib(k - 1, depth + 1) + fib(k - 2, depth + 1);
    };
    fib(clampedN, 1);
    peakAuxSpace = maxDepth;
  }

  const durationMs = Math.max(0.01, Number((performance.now() - t0).toFixed(3)));
  return {
    n: clampedN,
    comparisons,
    swapsOrWrites,
    totalOps: comparisons + swapsOrWrites,
    peakAuxSpace,
    durationMs,
  };
}

export function sampleComplexityCurve(
  algId: ComplexityAlgorithmId,
  maxN: number,
  dist: InputDistribution
): ComplexityMetricPoint[] {
  const info = COMPLEXITY_ALGORITHMS.find((a) => a.id === algId)!;
  const upper = Math.min(maxN, info.maxN);
  const points: ComplexityMetricPoint[] = [];
  const steps = info.isExponential ? Math.min(upper, 12) : 14;
  for (let i = 1; i <= steps; i++) {
    const n = Math.max(2, Math.round((upper * i) / steps));
    if (points.length && points[points.length - 1].n === n) continue;
    points.push(runComplexityExperiment(algId, n, dist));
  }
  return points;
}
