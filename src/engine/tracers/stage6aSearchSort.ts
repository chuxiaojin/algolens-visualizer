import { CodeTracer } from '../CodeTracer';
import { parseAnchoredTemplates } from '../codeAnchors';
import { ArrayItem, LanguageId } from '../../types/trace';
import { LessonTracerRunner } from './stage1Foundations';

function make101Templates(intervalMode: string, buggyInfiniteLoop: boolean): Record<LanguageId, string> {
  if (intervalMode === 'half_open') {
    const upd = buggyInfiniteLoop
      ? 'if (nums[m] < target) i = m; // @bug @step:go_right @note:错误：未跳过 m，当区间剩 2 元素时死循环！'
      : 'if (nums[m] < target) i = m + 1; // @step:go_right @note:左闭区跳过 m';
    const updPy = buggyInfiniteLoop
      ? 'if nums[m] < target: i = m # @bug @step:go_right @note:错误未加 1 导致死循环'
      : 'if nums[m] < target: i = m + 1 # @step:go_right';
    return {
      cpp: `int binarySearchEdge(vector<int>& nums, int target) {
    int i = 0, j = nums.size(); // @step:init @note:左闭右开区间 [i, j)，右边界初始化为 n
    while (i < j) {
        int m = i + (j - i) / 2;
        ${upd}
        else if (nums[m] > target) j = m; // @step:go_left @note:右开区间令 j = m
        else return m; // @step:found @step:done
    }
    return -1; // @step:done
}`,
      python: `def binary_search_edge(nums: list[int], target: int) -> int:
    i, j = 0, len(nums) # @step:init @note:左闭右开 [i, j)
    while i < j:
        m = i + (j - i) // 2
        ${updPy}
        elif nums[m] > target: j = m # @step:go_left
        else: return m # @step:found @step:done
    return -1 # @step:done`,
      java: `int binarySearchEdge(int[] nums, int target) {
    int i = 0, j = nums.length; // @step:init
    while (i < j) {
        int m = i + (j - i) / 2;
        ${upd}
        else if (nums[m] > target) j = m; // @step:go_left
        else return m; // @step:found @step:done
    }
    return -1; // @step:done
}`,
      javascript: `function binarySearchEdge(nums, target) {
    let i = 0, j = nums.length; // @step:init
    while (i < j) {
        const m = i + Math.floor((j - i) / 2);
        ${upd}
        else if (nums[m] > target) j = m; // @step:go_left
        else return m; // @step:found @step:done
    }
    return -1; // @step:done
}`,
    };
  }

  if (intervalMode === 'left_bound') {
    const upd = buggyInfiniteLoop
      ? 'if (nums[m] < target) i = m; // @bug @step:go_right @note:错误未写 i = m + 1 导致死循环！'
      : 'if (nums[m] < target) i = m + 1; // @step:go_right';
    const updPy = buggyInfiniteLoop
      ? 'if nums[m] < target: i = m # @bug @step:go_right'
      : 'if nums[m] < target: i = m + 1 # @step:go_right';
    return {
      cpp: `int binarySearchLeftBound(vector<int>& nums, int target) {
    int i = 0, j = nums.size() - 1; // @step:init @note:双闭区间查找首个 target 左边界
    while (i <= j) {
        int m = i + (j - i) / 2;
        ${upd}
        else j = m - 1; // @step:go_left @note:遇到 nums[m] >= target 均收紧右边界向左逼近
    }
    return i; // @step:done @note:循环结束时 i 指向首个 >= target 的位置
}`,
      python: `def binary_search_left_bound(nums: list[int], target: int) -> int:
    i, j = 0, len(nums) - 1 # @step:init
    while i <= j:
        m = i + (j - i) // 2
        ${updPy}
        else: j = m - 1 # @step:go_left @note:相等时继续向左逼近
    return i # @step:done`,
      java: `int binarySearchLeftBound(int[] nums, int target) {
    int i = 0, j = nums.length - 1; // @step:init
    while (i <= j) {
        int m = i + (j - i) / 2;
        ${upd}
        else j = m - 1; // @step:go_left
    }
    return i; // @step:done
}`,
      javascript: `function binarySearchLeftBound(nums, target) {
    let i = 0, j = nums.length - 1; // @step:init
    while (i <= j) {
        const m = i + Math.floor((j - i) / 2);
        ${upd}
        else j = m - 1; // @step:go_left
    }
    return i; // @step:done
}`,
    };
  }

  // closed [i, j]
  const upd = buggyInfiniteLoop
    ? 'if (nums[m] < target) i = m; // @bug @step:go_right @note:破坏实验：i = m 在相邻两元素时会导致死循环！'
    : 'if (nums[m] < target) i = m + 1; // @step:go_right @note:必须跳过中点 m 避免死循环';
  const updPy = buggyInfiniteLoop
    ? 'if nums[m] < target: i = m # @bug @step:go_right @note:破坏实验：未 +1 触发死循环'
    : 'if nums[m] < target: i = m + 1 # @step:go_right';
  return {
    cpp: `int binarySearch(vector<int>& nums, int target) {
    int i = 0, j = nums.size() - 1; // @step:init @note:双闭区间 [i, j]
    while (i <= j) {
        int m = i + (j - i) / 2;
        ${upd}
        else if (nums[m] > target) j = m - 1; // @step:go_left
        else return m; // @step:found
    }
    return -1; // @step:done
}`,
    python: `def binary_search(nums: list[int], target: int) -> int:
    i, j = 0, len(nums) - 1 # @step:init @note:双闭区间 [i, j]
    while i <= j:
        m = i + (j - i) // 2
        ${updPy}
        elif nums[m] > target: j = m - 1 # @step:go_left
        else: return m # @step:found
    return -1 # @step:done`,
    java: `int binarySearch(int[] nums, int target) {
    int i = 0, j = nums.length - 1; // @step:init
    while (i <= j) {
        int m = i + (j - i) / 2;
        ${upd}
        else if (nums[m] > target) j = m - 1; // @step:go_left
        else return m; // @step:found
    }
    return -1; // @step:done
}`,
    javascript: `function binarySearch(nums, target) {
    let i = 0, j = nums.length - 1; // @step:init
    while (i <= j) {
        const m = i + Math.floor((j - i) / 2);
        ${upd}
        else if (nums[m] > target) j = m - 1; // @step:go_left
        else return m; // @step:found
    }
    return -1; // @step:done
}`,
  };
}

function make111Templates(algo: string, pivotStrategy: string): Record<LanguageId, string> {
  switch (algo) {
    case 'selection':
      return {
        cpp: `void selectionSort(vector<int>& nums) { // @step:init
    for (int i = 0; i < nums.size() - 1; i++) {
        int k = i;
        for (int j = i + 1; j < nums.size(); j++) {
            if (nums[j] < nums[k]) k = j; // @step:cmp @note:扫描未排序区间最小元素
        }
        swap(nums[i], nums[k]); // @step:swap @note:远距离交换会打乱同值相对顺序（不稳定）
    }
    return; // @step:done
}`,
        python: `def selection_sort(nums: list[int]): # @step:init
    for i in range(len(nums) - 1):
        k = i
        for j in range(i + 1, len(nums)):
            if nums[j] < nums[k]: k = j # @step:cmp
        nums[i], nums[k] = nums[k], nums[i] # @step:swap
    return nums # @step:done`,
        java: `void selectionSort(int[] nums) { // @step:init
    for (int i = 0; i < nums.length - 1; i++) {
        int k = i;
        for (int j = i + 1; j < nums.length; j++) {
            if (nums[j] < nums[k]) k = j; // @step:cmp
        }
        int t = nums[i]; nums[i] = nums[k]; nums[k] = t; // @step:swap
    }
    return; // @step:done
}`,
        javascript: `function selectionSort(nums) { // @step:init
    for (let i = 0; i < nums.length - 1; i++) {
        let k = i;
        for (let j = i + 1; j < nums.length; j++) {
            if (nums[j] < nums[k]) k = j; // @step:cmp
        }
        [nums[i], nums[k]] = [nums[k], nums[i]]; // @step:swap
    }
    return nums; // @step:done
}`,
      };
    case 'bubble':
      return {
        cpp: `void bubbleSort(vector<int>& nums) { // @step:init
    for (int i = nums.size() - 1; i > 0; i--) {
        bool flag = false;
        for (int j = 0; j < i; j++) {
            if (nums[j] > nums[j + 1]) { // @step:cmp @note:仅严格大于才交换，保持稳定排序
                swap(nums[j], nums[j + 1]); // @step:swap
                flag = true;
            }
        }
        if (!flag) break;
    }
    return; // @step:done
}`,
        python: `def bubble_sort(nums: list[int]): # @step:init
    for i in range(len(nums) - 1, 0, -1):
        flag = False
        for j in range(i):
            if nums[j] > nums[j + 1]: # @step:cmp
                nums[j], nums[j + 1] = nums[j + 1], nums[j] # @step:swap
                flag = True
        if not flag: break
    return nums # @step:done`,
        java: `void bubbleSort(int[] nums) { // @step:init
    for (int i = nums.length - 1; i > 0; i--) {
        boolean flag = false;
        for (int j = 0; j < i; j++) {
            if (nums[j] > nums[j + 1]) { // @step:cmp
                int t = nums[j]; nums[j] = nums[j + 1]; nums[j + 1] = t; // @step:swap
                flag = true;
            }
        }
        if (!flag) break;
    }
    return; // @step:done
}`,
        javascript: `function bubbleSort(nums) { // @step:init
    for (let i = nums.length - 1; i > 0; i--) {
        let flag = false;
        for (let j = 0; j < i; j++) {
            if (nums[j] > nums[j + 1]) { // @step:cmp
                [nums[j], nums[j + 1]] = [nums[j + 1], nums[j]]; // @step:swap
                flag = true;
            }
        }
        if (!flag) break;
    }
    return nums; // @step:done
}`,
      };
    case 'insertion':
      return {
        cpp: `void insertionSort(vector<int>& nums) { // @step:init
    for (int i = 1; i < nums.size(); i++) {
        int base = nums[i], j = i - 1;
        while (j >= 0 && nums[j] > base) {
            nums[j + 1] = nums[j]; // @step:shift @note:比 base 大的元素右移一格
            j--;
        }
        nums[j + 1] = base; // @step:place @note:将 base 放入已排序区间空位
    }
    return; // @step:done
}`,
        python: `def insertion_sort(nums: list[int]): # @step:init
    for i in range(1, len(nums)):
        base, j = nums[i], i - 1
        while j >= 0 and nums[j] > base:
            nums[j + 1] = nums[j] # @step:shift
            j -= 1
        nums[j + 1] = base # @step:place
    return nums # @step:done`,
        java: `void insertionSort(int[] nums) { // @step:init
    for (int i = 1; i < nums.length; i++) {
        int base = nums[i], j = i - 1;
        while (j >= 0 && nums[j] > base) {
            nums[j + 1] = nums[j]; // @step:shift
            j--;
        }
        nums[j + 1] = base; // @step:place
    }
    return; // @step:done
}`,
        javascript: `function insertionSort(nums) { // @step:init
    for (let i = 1; i < nums.length; i++) {
        let base = nums[i], j = i - 1;
        while (j >= 0 && nums[j] > base) {
            nums[j + 1] = nums[j]; // @step:shift
            j--;
        }
        nums[j + 1] = base; // @step:place
    }
    return nums; // @step:done
}`,
      };
    case 'shell':
      return {
        cpp: `void shellSort(vector<int>& nums) { // @step:init
    for (int gap = nums.size() / 2; gap > 0; gap /= 2) {
        for (int i = gap; i < nums.size(); i++) {
            int tmp = nums[i], j = i;
            while (j >= gap && nums[j - gap] > tmp) {
                nums[j] = nums[j - gap]; // @step:swap @note:按步长 gap 分组插排，缩小逆序距离
                j -= gap;
            }
            nums[j] = tmp;
        }
    }
    return; // @step:done
}`,
        python: `def shell_sort(nums: list[int]): # @step:init
    gap = len(nums) // 2
    while gap > 0:
        for i in range(gap, len(nums)):
            tmp, j = nums[i], i
            while j >= gap and nums[j - gap] > tmp:
                nums[j] = nums[j - gap] # @step:swap
                j -= gap
            nums[j] = tmp
        gap //= 2
    return nums # @step:done`,
        java: `void shellSort(int[] nums) { // @step:init
    for (int gap = nums.length / 2; gap > 0; gap /= 2) {
        for (int i = gap; i < nums.length; i++) {
            int tmp = nums[i], j = i;
            while (j >= gap && nums[j - gap] > tmp) {
                nums[j] = nums[j - gap]; // @step:swap
                j -= gap;
            }
            nums[j] = tmp;
        }
    }
    return; // @step:done
}`,
        javascript: `function shellSort(nums) { // @step:init
    for (let gap = Math.floor(nums.length / 2); gap > 0; gap = Math.floor(gap / 2)) {
        for (let i = gap; i < nums.length; i++) {
            let tmp = nums[i], j = i;
            while (j >= gap && nums[j - gap] > tmp) {
                nums[j] = nums[j - gap]; // @step:swap
                j -= gap;
            }
            nums[j] = tmp;
        }
    }
    return nums; // @step:done
}`,
      };
    case 'merge':
      return {
        cpp: `void mergeSort(vector<int>& nums, int l, int r) { // @step:init
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(nums, l, m);
    mergeSort(nums, m + 1, r);
    // 合并两个有序子区间 [l, m] 与 [m+1, r]
    merge(nums, l, m, r); // @step:merge @note:<= 优先取左半区元素，保证归并排序稳定性
    return; // @step:done
}`,
        python: `def merge_sort(nums: list[int], l: int, r: int): # @step:init
    if l >= r: return
    m = l + (r - l) // 2
    merge_sort(nums, l, m)
    merge_sort(nums, m + 1, r)
    merge(nums, l, m, r) # @step:merge @note:稳定归并两个有序子区间
    return nums # @step:done`,
        java: `void mergeSort(int[] nums, int l, int r) { // @step:init
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(nums, l, m);
    mergeSort(nums, m + 1, r);
    merge(nums, l, m, r); // @step:merge
    return; // @step:done
}`,
        javascript: `function mergeSort(nums, l, r) { // @step:init
    if (l >= r) return;
    const m = l + Math.floor((r - l) / 2);
    mergeSort(nums, l, m);
    mergeSort(nums, m + 1, r);
    merge(nums, l, m, r); // @step:merge
    return nums; // @step:done
}`,
      };
    case 'heap':
      return {
        cpp: `void heapSort(vector<int>& nums) { // @step:init
    for (int i = nums.size() / 2 - 1; i >= 0; i--)
        siftDown(nums, nums.size(), i); // @step:sift @note:自底向上建大顶堆
    for (int i = nums.size() - 1; i > 0; i--) {
        swap(nums[0], nums[i]); // @step:extract @note:堆顶最大值换到末尾已排序区
        siftDown(nums, i, 0);
    }
    return; // @step:done
}`,
        python: `def heap_sort(nums: list[int]): # @step:init
    for i in range(len(nums) // 2 - 1, -1, -1):
        sift_down(nums, len(nums), i) # @step:sift
    for i in range(len(nums) - 1, 0, -1):
        nums[0], nums[i] = nums[i], nums[0] # @step:extract
        sift_down(nums, i, 0)
    return nums # @step:done`,
        java: `void heapSort(int[] nums) { // @step:init
    for (int i = nums.length / 2 - 1; i >= 0; i--)
        siftDown(nums, nums.length, i); // @step:sift
    for (int i = nums.length - 1; i > 0; i--) {
        int t = nums[0]; nums[0] = nums[i]; nums[i] = t; // @step:extract
        siftDown(nums, i, 0);
    }
    return; // @step:done
}`,
        javascript: `function heapSort(nums) { // @step:init
    for (let i = Math.floor(nums.length / 2) - 1; i >= 0; i--)
        siftDown(nums, nums.length, i); // @step:sift
    for (let i = nums.length - 1; i > 0; i--) {
        [nums[0], nums[i]] = [nums[i], nums[0]]; // @step:extract
        siftDown(nums, i, 0);
    }
    return nums; // @step:done
}`,
      };
    case 'counting':
    case 'bucket':
      return {
        cpp: `void bucketCountingSort(vector<int>& nums) { // @step:init
    // 将元素按数值大小分发到对应桶/计数槽
    for (int num : nums) buckets[bucketIndex(num)].push_back(num); // @step:bucket @note:非比较分桶，稳定收集
    int idx = 0;
    for (auto& b : buckets) {
        sort(b.begin(), b.end());
        for (int num : b) nums[idx++] = num; // @step:done
    }
}`,
        python: `def bucket_counting_sort(nums: list[int]): # @step:init
    for num in nums: buckets[bucket_index(num)].append(num) # @step:bucket @note:稳定落桶
    idx = 0
    for b in buckets:
        b.sort()
        for num in b: nums[idx] = num; idx += 1 # @step:done`,
        java: `void bucketCountingSort(int[] nums) { // @step:init
    for (int num : nums) buckets[bucketIndex(num)].add(num); // @step:bucket
    int idx = 0;
    for (List<Integer> b : buckets) {
        Collections.sort(b);
        for (int num : b) nums[idx++] = num; // @step:done
    }
}`,
        javascript: `function bucketCountingSort(nums) { // @step:init
    for (const num of nums) buckets[bucketIndex(num)].push(num); // @step:bucket
    let idx = 0;
    for (const b of buckets) {
        b.sort((a, c) => a - c);
        for (const num of b) nums[idx++] = num; // @step:done
    }
}`,
      };
    case 'radix':
      return {
        cpp: `void radixSort(vector<int>& nums) { // @step:init
    int maxVal = *max_element(nums.begin(), nums.end());
    for (int exp = 1; maxVal / exp > 0; exp *= 10) {
        countingSortDigit(nums, exp); // @step:digit @note:按个位→十位→百位逐轮稳定计数收集
    }
    return; // @step:done
}`,
        python: `def radix_sort(nums: list[int]): # @step:init
    max_val, exp = max(nums), 1
    while max_val // exp > 0:
        counting_sort_digit(nums, exp) # @step:digit @note:逐权位稳定分桶收集
        exp *= 10
    return nums # @step:done`,
        java: `void radixSort(int[] nums) { // @step:init
    int maxVal = Arrays.stream(nums).max().getAsInt();
    for (int exp = 1; maxVal / exp > 0; exp *= 10) {
        countingSortDigit(nums, exp); // @step:digit
    }
    return; // @step:done
}`,
        javascript: `function radixSort(nums) { // @step:init
    const maxVal = Math.max(...nums);
    for (let exp = 1; Math.floor(maxVal / exp) > 0; exp *= 10) {
        countingSortDigit(nums, exp); // @step:digit
    }
    return nums; // @step:done
}`,
      };
    default: {
      // quick sort (first vs median3)
      const medLine =
        pivotStrategy === 'median3'
          ? '    swap(nums[left], nums[medianThree(nums, left, right)]); // @step:median @note:三数取中防有序序列退化为 O(n²)\n'
          : '';
      const medLinePy =
        pivotStrategy === 'median3'
          ? '    med = median_three(nums, left, right); nums[left], nums[med] = nums[med], nums[left] # @step:median\n'
          : '';
      return {
        cpp: `int partition(vector<int>& nums, int left, int right) { // @step:init
${medLine}    int i = left, j = right;
    while (i < j) {
        while (i < j && nums[j] >= nums[left]) j--; // @step:j_scan @note:右哨兵找首个严格小于基准的元素
        while (i < j && nums[i] <= nums[left]) i++; // @step:i_scan @note:左哨兵找首个严格大于基准的元素
        swap(nums[i], nums[j]); // @step:swap_ij
    }
    swap(nums[i], nums[left]); // @step:pivot_place @note:将基准换至分界点 i
    return i; // @step:done
}`,
        python: `def partition(nums: list[int], left: int, right: int) -> int: # @step:init
${medLinePy}    i, j = left, right
    while i < j:
        while i < j and nums[j] >= nums[left]: j -= 1 # @step:j_scan
        while i < j and nums[i] <= nums[left]: i += 1 # @step:i_scan
        nums[i], nums[j] = nums[j], nums[i] # @step:swap_ij
    nums[i], nums[left] = nums[left], nums[i] # @step:pivot_place
    return i # @step:done`,
        java: `int partition(int[] nums, int left, int right) { // @step:init
${medLine}    int i = left, j = right;
    while (i < j) {
        while (i < j && nums[j] >= nums[left]) j--; // @step:j_scan
        while (i < j && nums[i] <= nums[left]) i++; // @step:i_scan
        swap(nums, i, j); // @step:swap_ij
    }
    swap(nums, i, left); // @step:pivot_place
    return i; // @step:done
}`,
        javascript: `function partition(nums, left, right) { // @step:init
${medLine}    let i = left, j = right;
    while (i < j) {
        while (i < j && nums[j] >= nums[left]) j--; // @step:j_scan
        while (i < j && nums[i] <= nums[left]) i++; // @step:i_scan
        [nums[i], nums[j]] = [nums[j], nums[i]]; // @step:swap_ij
    }
    [nums[i], nums[left]] = [nums[left], nums[i]]; // @step:pivot_place
    return i; // @step:done
}`,
      };
    }
  }
}

export const runStage6aLesson: LessonTracerRunner = (lessonId, input, controls, faults) => {
  const tracer = new CodeTracer(3000);

  if (lessonId === '10-1-binary-search') {
    const raw = Array.isArray(input.nums) ? input.nums.map(Number) : [1, 3, 6, 6, 6, 12, 15];
    const nums = [...raw].sort((a, b) => a - b);
    const target = Number(input.target ?? 6);
    const intervalMode = String(controls.intervalMode ?? 'closed');
    const buggyInfiniteLoop = Boolean(faults.infiniteLoopBug);

    const parsed = parseAnchoredTemplates(make101Templates(intervalMode, buggyInfiniteLoop));
    tracer.setAnchorMap(parsed.anchorMap);

    let i = 0;
    let j = intervalMode === 'half_open' ? nums.length : nums.length - 1;
    let guard = 0;

    const emitSearch = (
      tag: 'init' | 'compare' | 'found' | 'warning' | 'complete',
      anchor: string,
      msg: string,
      m?: number,
      warning?: string
    ) => {
      const rightBound = intervalMode === 'half_open' ? j - 1 : j;
      tracer.emit({
        semanticTag: tag,
        isMajorStep: true,
        anchor,
        variables: { target, i, j, m: m ?? '-', interval: intervalMode === 'half_open' ? `[${i}, ${j})` : `[${i}, ${j}]` },
        scenes: [
          {
            id: 'bs-array',
            title: `二分查找有序区间 (${intervalMode === 'half_open' ? '左闭右开 [i, j)' : intervalMode === 'left_bound' ? '查找左边界' : '双闭区间 [i, j]'}) · target=${target}`,
            kind: 'array',
            displayMode: 'boxes',
            activeRange: i <= rightBound ? [i, rightBound] : undefined,
            items: nums.map((v, idx) => ({
              id: `bs_${idx}`,
              value: v,
              state:
                idx === m
                  ? v === target && intervalMode !== 'left_bound'
                    ? 'done'
                    : 'pivot'
                  : idx < i || idx > rightBound
                  ? 'eliminated'
                  : 'default',
            })),
            pointers: [
              ...(i < nums.length ? [{ name: 'i', index: i, color: 'compare' as const }] : []),
              ...(Math.max(0, Math.min(nums.length - 1, j)) >= 0
                ? [{ name: 'j', index: Math.max(0, Math.min(nums.length - 1, j)), color: 'compare' as const, position: 'bottom' as const }]
                : []),
              ...(m !== undefined ? [{ name: 'm', index: m, color: 'pivot' as const }] : []),
            ],
          },
        ],
        warningBanner: warning,
        explanation: msg,
      });
    };

    emitSearch('init', 'init', `初始化搜索区间，target=${target}。`);

    while (intervalMode === 'half_open' ? i < j : i <= j) {
      guard++;
      if (guard > 16) {
        emitSearch(
          'warning',
          'go_right',
          `陷入死循环！因为错误地写成了 i = m（未加 1），当区间缩小到相邻 2 个元素时 m == i，区间无法继续缩小！`,
          i,
          '检测到二分死循环：错误更新 i = m 导致边界原地踏步！'
        );
        break;
      }
      const m = i + Math.floor((j - i) / 2);
      tracer.addMetrics(1, 0);
      if (nums[m] < target) {
        emitSearch(
          'compare',
          'go_right',
          `中点 nums[${m}] = ${nums[m]} < ${target}，说明目标在右半区，收缩左边界${buggyInfiniteLoop ? '（错误：i = m）' : ' i = m + 1'}。`,
          m
        );
        i = buggyInfiniteLoop ? m : m + 1;
      } else if (nums[m] > target) {
        emitSearch('compare', 'go_left', `中点 nums[${m}] = ${nums[m]} > ${target}，排除右半区，收缩右边界。`, m);
        j = intervalMode === 'half_open' ? m : m - 1;
      } else {
        if (intervalMode === 'left_bound') {
          emitSearch('compare', 'go_left', `命中相等值 nums[${m}] == ${target}，但为寻找【最左边界】，继续收缩右边界 j = m - 1 向左逼近！`, m);
          j = m - 1;
        } else {
          emitSearch('found', 'found', `命中目标！nums[${m}] == ${target}，返回下标 ${m}。`, m);
          break;
        }
      }
    }

    if (intervalMode === 'left_bound') {
      const foundLeft = i < nums.length && nums[i] === target;
      emitSearch(
        'complete',
        'done',
        foundLeft ? `循环结束！指针 i 最终停靠在第一个 ${target} 的左边界下标 ${i}。` : `未找到 ${target}，指针 i 停在首个大于它的插入点下标 ${i}。`,
        i < nums.length ? i : undefined
      );
    } else if (tracer.getSteps()[tracer.getSteps().length - 1]?.semanticTag !== 'found' && tracer.getSteps()[tracer.getSteps().length - 1]?.semanticTag !== 'warning') {
      emitSearch('complete', 'done', `循环结束：未找到 ${target}，指针 i=${i} 为其应插入位置。`);
    }

    return {
      lessonId,
      steps: tracer.getSteps(),
      codeTemplates: parsed.codeTemplates,
      lineAnnotations: parsed.lineAnnotations,
      bugLines: parsed.bugLines,
      anchorMap: parsed.anchorMap,
    };
  }

  // 11-1-ten-sorting-algorithms
  const rawNums = Array.isArray(input.nums) ? input.nums.map(Number) : [4, 5, 1, 5, 2, 7, 3];
  const algo = String(controls.algorithm ?? 'quick');
  const pivotStrategy = String(controls.pivotStrategy ?? 'first');

  const parsed = parseAnchoredTemplates(make111Templates(algo, pivotStrategy));
  tracer.setAnchorMap(parsed.anchorMap);

  const seenCount = new Map<number, number>();
  interface SortElem {
    id: string;
    val: number;
    tag?: 'A' | 'B';
  }
  const arr: SortElem[] = rawNums.map((v, idx) => {
    const c = (seenCount.get(v) ?? 0) + 1;
    seenCount.set(v, c);
    return {
      id: `el_${idx}_${v}`,
      val: v,
      tag: c === 1 && rawNums.filter((x) => x === v).length > 1 ? 'A' : c === 2 ? 'B' : undefined,
    };
  });

  const emitArr = (
    tag: 'init' | 'compare' | 'swap' | 'complete',
    anchor: string,
    msg: string,
    opts?: {
      compareIdx?: number[];
      swapIdx?: number[];
      doneIdx?: number[];
      pivotIdx?: number;
      pointers?: { name: string; index: number }[];
      buckets?: { index: number; label: string; entries: { id: string; key: string; state: 'default' | 'compare' | 'done' }[] }[];
    }
  ) => {
    const items: ArrayItem[] = arr.map((el, idx) => ({
      id: el.id,
      value: el.val,
      stabilityTag: el.tag,
      state:
        opts?.swapIdx?.includes(idx)
          ? 'swap'
          : opts?.pivotIdx === idx
          ? 'pivot'
          : opts?.compareIdx?.includes(idx)
          ? 'compare'
          : opts?.doneIdx?.includes(idx)
          ? 'done'
          : 'default',
    }));

    const scenes: any[] = [
      {
        id: 'sort-main',
        title: `十大排序实验室 — ${algo.toUpperCase()} 排序（含同值稳定性双色圆点 A/B 验证）`,
        kind: 'array',
        displayMode: 'dual',
        items,
        pointers: opts?.pointers?.map((p) => ({ ...p, color: 'pivot' })),
      },
    ];
    if (opts?.buckets) {
      scenes.push({
        id: 'sort-buckets',
        title: '非比较排序分桶收集槽视图',
        kind: 'array',
        displayMode: 'buckets',
        items: [],
        buckets: opts.buckets,
      });
    }

    tracer.emit({
      semanticTag: tag,
      isMajorStep: tag !== 'compare',
      anchor,
      variables: { algorithm: algo, array: `[${arr.map((x) => x.val).join(', ')}]` },
      scenes,
      explanation: msg,
    });
  };

  emitArr('init', 'init', `开始执行 ${algo} 排序，初始序列 [${arr.map((x) => x.val).join(', ')}]。`);

  const doneSet = new Set<number>();

  if (algo === 'selection') {
    for (let i = 0; i < arr.length - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) {
        tracer.addMetrics(1, 0);
        emitArr('compare', 'cmp', `选择排序：比较 [${j}]=${arr[j].val} 与当前最小值 [${minIdx}]=${arr[minIdx].val}`, {
          compareIdx: [j, minIdx],
          doneIdx: Array.from(doneSet),
          pointers: [
            { name: 'i', index: i },
            { name: 'min', index: minIdx },
            { name: 'j', index: j },
          ],
        });
        if (arr[j].val < arr[minIdx].val) minIdx = j;
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        tracer.addMetrics(0, 1);
        emitArr('swap', 'swap', `将本轮最小元素交换到下标 ${i}（注意：远距离交换可能打乱同值 _A/_B 相对顺序，因此选择排序不稳定！）`, {
          swapIdx: [i, minIdx],
          doneIdx: Array.from(doneSet),
        });
      }
      doneSet.add(i);
    }
    doneSet.add(arr.length - 1);
  } else if (algo === 'bubble') {
    for (let i = arr.length - 1; i > 0; i--) {
      let swapped = false;
      for (let j = 0; j < i; j++) {
        tracer.addMetrics(1, 0);
        emitArr('compare', 'cmp', `冒泡比较相邻元素 [${j}]=${arr[j].val} 与 [${j + 1}]=${arr[j + 1].val}`, {
          compareIdx: [j, j + 1],
          doneIdx: Array.from(doneSet),
        });
        if (arr[j].val > arr[j + 1].val) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          tracer.addMetrics(0, 1);
          swapped = true;
          emitArr('swap', 'swap', `相邻逆序交换 ${arr[j + 1].val} ↔ ${arr[j].val}（严格大于才换，保持稳定）。`, {
            swapIdx: [j, j + 1],
            doneIdx: Array.from(doneSet),
          });
        }
      }
      doneSet.add(i);
      if (!swapped) break;
    }
  } else if (algo === 'insertion') {
    doneSet.add(0);
    for (let i = 1; i < arr.length; i++) {
      const base = arr[i];
      let j = i - 1;
      while (j >= 0 && arr[j].val > base.val) {
        tracer.addMetrics(1, 1);
        arr[j + 1] = arr[j];
        emitArr('swap', 'shift', `插入排序：将 ${arr[j].val} 右移一格为基准 ${base.val} 腾位。`, {
          swapIdx: [j, j + 1],
          doneIdx: Array.from(doneSet),
        });
        j--;
      }
      arr[j + 1] = base;
      doneSet.add(i);
      emitArr('swap', 'place', `将 ${base.val} 插入已排序区间下标 ${j + 1}。`, {
        swapIdx: [j + 1],
        doneIdx: Array.from(doneSet),
      });
    }
  } else if (algo === 'shell') {
    for (let gap = Math.floor(arr.length / 2); gap > 0; gap = Math.floor(gap / 2)) {
      for (let i = gap; i < arr.length; i++) {
        const temp = arr[i];
        let j = i;
        while (j >= gap && arr[j - gap].val > temp.val) {
          tracer.addMetrics(1, 1);
          arr[j] = arr[j - gap];
          emitArr('swap', 'swap', `希尔排序 (gap=${gap})：跨步长右移 [${j - gap}] → [${j}]`, { swapIdx: [j, j - gap] });
          j -= gap;
        }
        arr[j] = temp;
      }
    }
  } else if (algo === 'merge') {
    const mergeSort = (l: number, r: number) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      tracer.pushFrame('mergeSort', `[${l}, ${r}]`, { l, m, r }, { highlightRange: [l, r] });
      mergeSort(l, m);
      mergeSort(m + 1, r);
      const merged: SortElem[] = [];
      let i = l;
      let j = m + 1;
      while (i <= m && j <= r) {
        tracer.addMetrics(1, 0);
        if (arr[i].val <= arr[j].val) merged.push(arr[i++]);
        else merged.push(arr[j++]);
      }
      while (i <= m) merged.push(arr[i++]);
      while (j <= r) merged.push(arr[j++]);
      for (let k = 0; k < merged.length; k++) {
        arr[l + k] = merged[k];
        tracer.addMetrics(0, 1);
      }
      emitArr('swap', 'merge', `归并有序区间 [${l}, ${m}] 与 [${m + 1}, ${r}]，保持相等元素稳定性。`, {
        swapIdx: Array.from({ length: merged.length }, (_, k) => l + k),
      });
      tracer.popFrame();
    };
    mergeSort(0, arr.length - 1);
  } else if (algo === 'heap') {
    const siftDown = (n: number, i: number, anchor: string) => {
      while (true) {
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        let ma = i;
        if (l < n) {
          tracer.addMetrics(1, 0);
          if (arr[l].val > arr[ma].val) ma = l;
        }
        if (r < n) {
          tracer.addMetrics(1, 0);
          if (arr[r].val > arr[ma].val) ma = r;
        }
        if (ma === i) break;
        [arr[i], arr[ma]] = [arr[ma], arr[i]];
        tracer.addMetrics(0, 1);
        emitArr('swap', anchor, `堆排序下沉交换 [${i}] ↔ [${ma}]`, { swapIdx: [i, ma], doneIdx: Array.from(doneSet) });
        i = ma;
      }
    };
    for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i--) siftDown(arr.length, i, 'sift');
    for (let i = arr.length - 1; i > 0; i--) {
      [arr[0], arr[i]] = [arr[i], arr[0]];
      doneSet.add(i);
      emitArr('swap', 'extract', `将堆顶最大值 ${arr[i].val} 换到末尾已排序区 [${i}]`, {
        swapIdx: [0, i],
        doneIdx: Array.from(doneSet),
      });
      siftDown(i, 0, 'sift');
    }
  } else if (algo === 'counting' || algo === 'bucket') {
    const minV = Math.min(...arr.map((x) => x.val));
    const maxV = Math.max(...arr.map((x) => x.val));
    const span = Math.max(1, maxV - minV + 1);
    const bucketCount = algo === 'counting' ? Math.min(12, span) : 4;
    const buckets: SortElem[][] = Array.from({ length: bucketCount }, () => []);
    for (const el of arr) {
      const bi =
        algo === 'counting'
          ? Math.min(bucketCount - 1, Math.floor(((el.val - minV) / span) * bucketCount))
          : Math.min(bucketCount - 1, Math.floor(((el.val - minV) / span) * bucketCount));
      buckets[bi].push(el);
    }
    emitArr('swap', 'bucket', `${algo === 'counting' ? '计数' : '桶'}排序：将所有元素按数值落入对应分桶。`, {
      buckets: buckets.map((b, idx) => ({
        index: idx,
        label: algo === 'counting' ? `槽[${idx}]` : `桶[${idx}]`,
        entries: b.map((x) => ({ id: x.id, key: String(x.val), state: 'compare' })),
      })),
    });
    let idx = 0;
    for (const b of buckets) {
      b.sort((a, c) => a.val - c.val);
      for (const el of b) arr[idx++] = el;
    }
  } else if (algo === 'radix') {
    const maxV = Math.max(1, ...arr.map((x) => Math.abs(x.val)));
    for (let exp = 1; Math.floor(maxV / exp) > 0; exp *= 10) {
      const buckets: SortElem[][] = Array.from({ length: 10 }, () => []);
      for (const el of arr) {
        const digit = Math.floor(Math.abs(el.val) / exp) % 10;
        buckets[digit].push(el);
      }
      let k = 0;
      for (const b of buckets) for (const el of b) arr[k++] = el;
      emitArr('swap', 'digit', `基数排序按权位 exp=${exp}（个位→十位...）执行稳定分桶与收集。`, {
        buckets: buckets.map((b, idx) => ({
          index: idx,
          label: `余数${idx}`,
          entries: b.map((x) => ({ id: x.id, key: String(x.val), state: 'done' })),
        })),
      });
    }
  } else {
    const quickSort = (left: number, right: number) => {
      if (left >= right) {
        if (left === right) doneSet.add(left);
        return;
      }
      tracer.pushFrame('quickSort', `l=${left}, r=${right}`, { left, right }, { highlightRange: [left, right] });
      if (pivotStrategy === 'median3' && right - left >= 2) {
        const mid = (left + right) >> 1;
        const triple = [
          { idx: left, v: arr[left].val },
          { idx: mid, v: arr[mid].val },
          { idx: right, v: arr[right].val },
        ].sort((a, b) => a.v - b.v);
        if (triple[1].idx !== left) {
          [arr[left], arr[triple[1].idx]] = [arr[triple[1].idx], arr[left]];
          emitArr('swap', 'median', `三数取中优化：将中位数 ${arr[left].val} 换到基准位 [${left}]，防止有序输入退化为 O(n²)！`, {
            pivotIdx: left,
            swapIdx: [left, triple[1].idx],
          });
        }
      }

      let i = left;
      let j = right;
      const pivotVal = arr[left].val;
      while (i < j) {
        while (i < j && arr[j].val >= pivotVal) {
          tracer.addMetrics(1, 0);
          emitArr('compare', 'j_scan', `右哨兵 j=${j} (${arr[j].val}) >= 基准 ${pivotVal}，继续左移。`, {
            pivotIdx: left,
            compareIdx: [j],
            doneIdx: Array.from(doneSet),
            pointers: [
              { name: 'pivot', index: left },
              { name: 'i', index: i },
              { name: 'j', index: j },
            ],
          });
          j--;
        }
        while (i < j && arr[i].val <= pivotVal) {
          tracer.addMetrics(1, 0);
          emitArr('compare', 'i_scan', `左哨兵 i=${i} (${arr[i].val}) <= 基准 ${pivotVal}，继续右移。`, {
            pivotIdx: left,
            compareIdx: [i],
            doneIdx: Array.from(doneSet),
            pointers: [
              { name: 'pivot', index: left },
              { name: 'i', index: i },
              { name: 'j', index: j },
            ],
          });
          i++;
        }
        if (i < j) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
          tracer.addMetrics(0, 1);
          emitArr('swap', 'swap_ij', `交换哨兵停靠元素 [${i}] ↔ [${j}]！`, {
            pivotIdx: left,
            swapIdx: [i, j],
            doneIdx: Array.from(doneSet),
            pointers: [
              { name: 'pivot', index: left },
              { name: 'i', index: i },
              { name: 'j', index: j },
            ],
          });
        }
      }
      [arr[left], arr[i]] = [arr[i], arr[left]];
      tracer.addMetrics(0, 1);
      doneSet.add(i);
      emitArr('swap', 'pivot_place', `基准 ${pivotVal} 归位到下标 ${i}！左侧均 ≤ ${pivotVal}，右侧均 ≥ ${pivotVal}。`, {
        swapIdx: [left, i],
        doneIdx: Array.from(doneSet),
      });
      quickSort(left, i - 1);
      quickSort(i + 1, right);
      tracer.popFrame();
    };
    quickSort(0, arr.length - 1);
  }

  emitArr('complete', 'done', `排序完成！结果：[${arr.map((x) => x.val).join(', ')}]`, {
    doneIdx: arr.map((_, idx) => idx),
  });

  return {
    lessonId,
    steps: tracer.getSteps(),
    codeTemplates: parsed.codeTemplates,
    lineAnnotations: parsed.lineAnnotations,
    bugLines: parsed.bugLines,
    anchorMap: parsed.anchorMap,
  };
};
