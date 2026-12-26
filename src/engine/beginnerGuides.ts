export interface GlossaryTerm {
  term: string;
  plain: string;
}

export interface BeginnerLessonGuide {
  lessonId: string;
  guidingQuestion: string;
  tagline: string;
  analogyTitle: string;
  analogy: string;
  whyLearn: string;
  coreSteps: string[];
  watchFor: string;
  difficulty: 1 | 2 | 3;
  estimatedMinutes: number;
  glossary: GlossaryTerm[];
}

export const STARTER_TRACK_IDS: string[] = [
  '02-1-iteration-vs-recursion',
  '04-1-array-and-list',
  '10-1-binary-search',
  '11-1-ten-sorting-algorithms',
];

export const BEGINNER_GUIDES: Record<string, BeginnerLessonGuide> = {
  '02-1-iteration-vs-recursion': {
    lessonId: '02-1-iteration-vs-recursion',
    guidingQuestion: '同样是重复执行，为什么递归会占用越来越多的内存，而循环不会？',
    tagline: '理解循环迭代与递归调用栈的根本差异',
    analogyTitle: '计数器与套娃',
    analogy:
      '迭代像拿着计数器一步步数台阶，只需记住当前总数；递归则像拆开嵌套的木盒，外层盒盖必须先搁在一旁等里面算完，再一层层合拢返回。',
    whyLearn: '树、图、分治和动态规划都建立在循环与递归之上，看清调用栈是理解一切递归算法的前提。',
    coreSteps: [
      '先写明终止条件，确保递归在最小规模处停下来并返回结果。',
      '每次调用自身时将问题规模缩小一步，例如从求 n 的和转为求 n - 1 的和。',
      '最内层返回后，外层依次取回各自保存的局部变量并汇总结果。',
    ],
    watchFor: '观察调用栈如何随“递”的过程逐层压入，到达终止条件后又如何随“归”逐层弹出。',
    difficulty: 1,
    estimatedMinutes: 5,
    glossary: [
      { term: '迭代', plain: '使用 for 或 while 循环重复更新同一组变量，只占常数级栈空间。' },
      { term: '递归', plain: '函数直接或间接调用自身，将大问题拆成结构相同的更小问题。' },
      { term: '栈帧', plain: '每次函数调用在调用栈上分配的独立记录，用于保存本层参数与返回位置。' },
      { term: '终止条件', plain: '递归停止继续向下调用的边界判断；缺失会导致无限建帧直至栈溢出。' },
    ],
  },
  '02-2-complexity-analysis': {
    lessonId: '02-2-complexity-analysis',
    guidingQuestion: '当输入数据从 10 条变成 100 万条时，不同写法的耗时差距会拉大到什么程度？',
    tagline: '建立操作次数随数据规模增长的直观体感',
    analogyTitle: '翻书与配对',
    analogy:
      '逐页清点 100 页书需要 100 步，属于线性增长 O(n)；若每页都要和其余所有页两两核对，则需 10,000 步，属于平方增长 O(n²)；每次排除一半，只需 7 步，属于对数增长 O(log n)。',
    whyLearn: '衡量算法效率不看小数据下的几毫秒差异，而看规模放大后的增长趋势。',
    coreSteps: [
      '把输入规模记为 n，统计核心基本操作的执行次数。',
      '保留增长最快的主导项并省略常数系数，例如 3n + 5 记为 O(n)。',
      '同时关注算法运行所需的额外存储开销，即空间复杂度。',
    ],
    watchFor: '切换“单层线性 / 双层嵌套 / 倍增对数”，对比相同 n 下累计步数的变化幅度。',
    difficulty: 1,
    estimatedMinutes: 5,
    glossary: [
      { term: '时间复杂度', plain: '描述随着输入规模 n 增大，基本操作执行次数的渐进增长趋势。' },
      { term: 'O(1)', plain: '常数阶：操作次数与数据规模无关，一步完成。' },
      { term: 'O(log n)', plain: '对数阶：数据规模翻倍时，操作次数仅增加 1 次。' },
      { term: 'O(n²)', plain: '平方阶：常见于双层嵌套遍历，规模扩大 10 倍，操作数增至 100 倍。' },
    ],
  },
  '03-1-number-encoding': {
    lessonId: '03-1-number-encoding',
    guidingQuestion: '计算机底层只有 0 和 1，负数是如何参与加法运算的？',
    tagline: '从原码、反码到补码的二进制表示演变',
    analogyTitle: '8 位二进制开关',
    analogy:
      '硬件电路没有负号概念，于是将最高位约定为符号位，并通过“按位取反再加 1”的补码设计，使减法运算可以统一复用同一套加法器电路。',
    whyLearn: '理解补码就能解释有符号整数的取值范围与溢出回绕现象。',
    coreSteps: [
      '先写出数值绝对值的 8 位二进制，并用最高位 0/1 标记正负（原码）。',
      '保留符号位不变，将其余数值位逐位取反得到反码。',
      '在反码基础上加 1，得到计算机实际存储的补码。',
    ],
    watchFor: '留意符号位状态，以及反码加 1 时可能触发的连续进位过程。',
    difficulty: 2,
    estimatedMinutes: 6,
    glossary: [
      { term: '比特 (Bit)', plain: '二进制最小存储单位，仅取 0 或 1。' },
      { term: '补码', plain: '现代计算机表示有符号整数的标准编码，能将减法统一为加法且消除 -0 冗余。' },
      { term: '溢出回绕', plain: '数值超出固定位宽上限后高位被截断，结果绕回另一端。' },
    ],
  },
  '03-2-char-encoding': {
    lessonId: '03-2-char-encoding',
    guidingQuestion: '英文、汉字与表情符号占用字节不同，电脑读文件时怎么知道在哪里切分字符？',
    tagline: '拆解 Unicode 码点与 UTF-8 变长编码规则',
    analogyTitle: '统一编号与变长打包',
    analogy:
      'Unicode 为全球字符分配了唯一编号，而 UTF-8 是一套变长打包规则：英文只占 1 字节以节省空间，中文占 3 字节，通过字节前缀位标明长度边界。',
    whyLearn: '理解字符编码能从根源上定位乱码问题，并清楚字符串长度与字节数的区别。',
    coreSteps: [
      '查询字符对应的 Unicode 唯一码点编号。',
      '依据码点区间决定使用 1、2、3 或 4 个字节存储。',
      '按照 UTF-8 前缀模板填入有效二进制位，形成无歧义字节流。',
    ],
    watchFor: '切换英文、中文与表情样本，观察字节数与首字节高位前缀的变化。',
    difficulty: 2,
    estimatedMinutes: 5,
    glossary: [
      { term: 'ASCII', plain: '早期涵盖 128 个英文字母、数字与符号的 1 字节编码，UTF-8 对其完全兼容。' },
      { term: 'Unicode 码点', plain: '为世界各语言文字与符号分配的统一编号。' },
      { term: 'UTF-8', plain: '互联网通用的变长字符编码方式，兼顾英文紧凑性与多语言完整支持。' },
    ],
  },
  '04-1-array-and-list': {
    lessonId: '04-1-array-and-list',
    guidingQuestion: '为什么数组按编号取值极快，但在中间插入一个元素却代价高昂？',
    tagline: '连续内存的随机访问优势、搬移代价与动态扩容',
    analogyTitle: '连续编号的储物柜',
    analogy:
      '数组是一整排紧密相邻、从 0 开始编号的储物柜：知道编号即可一步定位；但若要在中间插进新格，后续所有物品都得依次右移；全部装满时则需整体搬到容量翻倍的新区域。',
    whyLearn: '数组是绝大多数线性结构、字符串与矩阵的底层基石。',
    coreSteps: [
      '随机访问：直接由 首地址 + 下标 × 元素大小 在 O(1) 时间内定位。',
      '中间插入：必须从尾部向前依次把后续元素右移一格，腾出目标槽位。',
      '动态扩容：容量满时分配 2 倍连续空间，将旧元素完整复制过去。',
    ],
    watchFor: '注意中间插入时元素如何从右向左依次挪动，以及触发扩容后的整体迁移。',
    difficulty: 1,
    estimatedMinutes: 6,
    glossary: [
      { term: '下标 (Index)', plain: '元素在连续数组中的位置编号，通常从 0 开始计数。' },
      { term: '随机访问', plain: '无需顺序扫描，凭下标直接计算出内存位置并在 O(1) 内访问。' },
      { term: '动态扩容', plain: '动态数组容量不足时，申请更大连续内存并迁移旧数据的过程。' },
    ],
  },
  '04-2-linked-list': {
    lessonId: '04-2-linked-list',
    guidingQuestion: '不想在插入时挪动一整排元素，数据还能怎样串联起来？',
    tagline: '通过节点指针串联分散内存，掌握安全改接顺序',
    analogyTitle: '逐环相扣的线索卡片',
    analogy:
      '链表不需要大片连续空间，每个节点分散存放在内存中，各自保存一份数据与指向下一节点的地址指针。插入新节点只需修改两根指针，不必移动其余元素。',
    whyLearn: '对照数组与链表，是建立“数据结构各有取舍”这一核心观念的第一课。',
    coreSteps: [
      '每个节点包含值域（val）与后继引用（next），尾节点指向空（nullptr）。',
      '插入节点 P 时务必“先连后继，再改前驱”：先让 P.next 指向原下一节点，再让前驱指向 P。',
      '按位查找无法直接跳转，必须从头节点沿指针逐一遍历。',
    ],
    watchFor: '盯紧节点插入时两根指针箭头的改接顺序，也可在“边界与错误对照”中查看写反顺序导致的断链。',
    difficulty: 1,
    estimatedMinutes: 7,
    glossary: [
      { term: '节点 (Node)', plain: '链表的基本单元，由数据值与指向相邻节点的指针组成。' },
      { term: '指针 (next)', plain: '保存下一节点内存位置的引用；末尾节点指向空（nullptr）。' },
      { term: '内存泄漏', plain: '因指针改接顺序错误导致后续节点失去可达引用，无法再访问或释放。' },
    ],
  },
  '04-3-memory-and-cache': {
    lessonId: '04-3-memory-and-cache',
    guidingQuestion: '数组和链表遍历一遍都是 O(n)，为什么数组在真实机器上常常快得多？',
    tagline: '从 CPU 缓存行预取机制理解内存局部性',
    analogyTitle: '桌面手边取书与跑远库房',
    analogy:
      'CPU 读取高速缓存比读取主内存快数十倍。访问数组某一元素时，硬件会顺带将紧邻的一整块数据预取进缓存，后续顺序访问直接命中；而链表节点地址零散，往往每次都要重新访问主存。',
    whyLearn: '了解硬件缓存行为，有助于解释理论复杂度相同但实测性能迥异的现象（选学）。',
    coreSteps: [
      '数组元素在物理内存中连续排列，触发缓存行预取后连续命中（Cache Hit）。',
      '链表节点分散在堆空间各处，跳转指针容易造成缓存失效（Cache Miss）。',
      '结合局部性原理，就能理解为何现代工程中连续内存结构往往具备显著常数优势。',
    ],
    watchFor: '对比两种结构在遍历过程中底部 Cache Hit 与 Cache Miss 计数的差距。',
    difficulty: 2,
    estimatedMinutes: 6,
    glossary: [
      { term: 'L1 缓存', plain: '集成在 CPU 内部的高速小容量存储器，访问延迟远低于主内存。' },
      { term: '缓存命中 (Hit)', plain: '所需数据已位于缓存中，无需访问慢速主存。' },
      { term: '空间局部性', plain: '访问某内存地址后，短时间内大概率会继续访问其相邻地址。' },
    ],
  },
  '05-1-stack-queue-deque': {
    lessonId: '05-1-stack-queue-deque',
    guidingQuestion: '给线性容器加上严格的进出约束，能解决哪些常见计算问题？',
    tagline: '后进先出的栈、先进先出的队列与取模绕回的环形数组',
    analogyTitle: '叠放的盘子与排队窗口',
    analogy:
      '栈只允许在同一端放入与取出，最后放上的最先取走；队列在队尾进入、队头离开，保持先来后到；环形队列通过首尾相接复用出队后空出的槽位。',
    whyLearn: '撤销操作、括号匹配、函数调用栈与广度优先搜索，底层都依赖栈与队列。',
    coreSteps: [
      '栈（Stack）：入栈 push 与出栈 pop 均在栈顶进行，遵循后进先出（LIFO）。',
      '队列（Queue）：队尾入队、队头出队，遵循先进先出（FIFO）。',
      '环形数组队列：利用取模运算 (front + size) % capacity 让指针到达末尾后自然绕回 0。',
    ],
    watchFor: '切换到环形队列，观察 front 与 rear 指针如何在圆环上移动而不浪费前端空位。',
    difficulty: 1,
    estimatedMinutes: 6,
    glossary: [
      { term: '栈 (LIFO)', plain: '后进先出结构，仅在栈顶一端执行插入和删除。' },
      { term: '队列 (FIFO)', plain: '先进先出结构，队尾插入、队头移除。' },
      { term: '取模绕回', plain: '通过求余运算将越界下标折回数组头部，实现定长数组循环复用。' },
    ],
  },
  '06-1-hash-table': {
    lessonId: '06-1-hash-table',
    guidingQuestion: '如何在百万级数据中跳过逐个比对，近乎一步定位目标记录？',
    tagline: '哈希映射、冲突消解、懒删除墓碑与负载扩容',
    analogyTitle: '按编号直达的分类抽屉',
    analogy:
      '哈希函数将键直接换算为桶下标，查询时无需顺序扫描。若不同键落入同一桶（冲突），可通过挂载链表或顺延探测空槽解决；当装载过满时执行扩容重哈希。',
    whyLearn: '哈希表（Map / Set / Dict）是实际开发与算法题中最常用的 O(1) 检索工具。',
    coreSteps: [
      '通过哈希函数（如 key % capacity）将键映射为数组中的桶下标。',
      '遇到哈希冲突时，按链式地址挂接，或按开放寻址线性/平方探测下一个空槽。',
      '负载因子超过 0.75 时扩容并重新映射所有键值对，维持查询高效。',
    ],
    watchFor: '注意映射落点与冲突顺延路径，以及开放寻址中删除元素后“墓碑标记”如何保证后续查找不断裂。',
    difficulty: 2,
    estimatedMinutes: 8,
    glossary: [
      { term: '哈希函数', plain: '将任意键快速计算为固定范围数组下标的确定性映射函数。' },
      { term: '哈希冲突', plain: '两个不同的键经过哈希计算后落到了同一个桶下标。' },
      { term: '负载因子', plain: '已存元素数与桶总数的比值，过高会导致冲突激增，需要扩容（Rehash）。' },
      { term: '墓碑 (Tombstone)', plain: '开放寻址删除后留下的占位标记，避免后续顺延查找提前终止。' },
    ],
  },
  '07-1-binary-tree-traversal': {
    lessonId: '07-1-binary-tree-traversal',
    guidingQuestion: '进入树形结构后不再是一条直线，怎样不重不漏地访问每个节点？',
    tagline: '层序队列遍历与前/中/后序深度优先遍历的访问时机',
    analogyTitle: '层级目录与树枝探访',
    analogy:
      '二叉树每个节点最多分出左、右两支。层序遍历像按楼层逐层清点；前、中、后序沿树枝走过的物理路线完全相同，差异仅在于将节点记入输出序列的时机不同。',
    whyLearn: '树的遍历是从线性结构迈向非线性层次结构的核心基本功。',
    coreSteps: [
      '层序遍历（BFS）：借助队列，每次出队一个节点并将其左右子节点依次入队。',
      '前 / 中 / 后序（DFS）：递归深入左子树与右子树。',
      '按记录根节点的先后区分：根左右为前序、左根右为中序、左右根为后序。',
    ],
    watchFor: '切换四种遍历方式，对比节点访问高亮顺序与底部输出序列的变化；也可以直接点击节点添加叶子。',
    difficulty: 1,
    estimatedMinutes: 8,
    glossary: [
      { term: '根 / 叶子节点', plain: '最顶层无父节点者为根；无左右子节点的末端节点为叶子。' },
      { term: '层序遍历', plain: '从上到下、从左到右逐层访问整棵树，依赖队列实现。' },
      { term: '前 / 中 / 后序', plain: '深度优先遍历的三种记录顺序，由访问当前节点相对左右子树的时机决定。' },
    ],
  },
  '07-2-binary-tree-array': {
    lessonId: '07-2-binary-tree-array',
    guidingQuestion: '不保存左右子节点指针，如何仅凭下标公式把一棵二叉树放进数组？',
    tagline: '完全二叉树的层序数组映射与 2i+1 / 2i+2 索引关系',
    analogyTitle: '按排编号的阶梯座位',
    analogy:
      '按层从左到右给树中位置依次编号后，任意下标为 i 的节点，其左子节点固定在 2i+1，右子节点固定在 2i+2，父节点固定在 ⌊(i-1)/2⌋，无需额外指针字段。',
    whyLearn: '这是堆（优先队列）得以用普通数组紧凑实现的底层原理。',
    coreSteps: [
      '根节点置于下标 0，按层从左至右依次填入数组。',
      '用算术公式 2i + 1、2i + 2 与 ⌊(i - 1) / 2⌋ 直接在父子节点间跳转。',
      '若树结构稀疏，缺失节点需填 null 占位，因此数组表示最适合完全二叉树。',
    ],
    watchFor: '将鼠标移至树节点或下方数组格子，观察上下两视图的索引联动高亮。',
    difficulty: 1,
    estimatedMinutes: 5,
    glossary: [
      { term: '完全二叉树', plain: '除最后一层外每层均填满，且最后一层节点连续靠左排列的二叉树。' },
      { term: '索引映射', plain: '用下标算式替代显式指针来表达树中的父子连接关系。' },
    ],
  },
  '07-3-binary-search-tree': {
    lessonId: '07-3-binary-search-tree',
    guidingQuestion: '给二叉树增加“左小右大”的有序约束后，查找与删除该如何维护？',
    tagline: '二叉搜索树的有序性质、度为 2 删除策略与斜树退化',
    analogyTitle: '分岔路口的数值路标',
    analogy:
      '每个节点都是一道分界线：左子树所有值都更小，右子树所有值都更大。查找时每走一步都能舍弃一整侧子树；但如果按单调递增顺序插入，树会退化成一条单链。',
    whyLearn: '二叉搜索树是理解平衡树、红黑树与数据库索引的起点。',
    coreSteps: [
      '保持不变式：任意节点值严格大于左子树所有节点、小于右子树所有节点。',
      '查找与插入：从根出发逐层比大小，小走左、大走右。',
      '删除度为 2 的节点时，用右子树最小节点（中序后继）替换当前值，再删去该后继节点。',
    ],
    watchFor: '观察查找路径上的值域收缩，并切换“斜树退化”样本查看有序插入导致的性能退化。',
    difficulty: 2,
    estimatedMinutes: 8,
    glossary: [
      { term: 'BST（二叉搜索树）', plain: '满足“左子树全小、右子树全大”有序约束的二叉树。' },
      { term: '中序后继', plain: '比当前节点大的最小节点，即其右子树中最靠左的节点。' },
      { term: '斜树退化', plain: '插入顺序单调导致节点全偏一侧，树高退化为 n，查找降至 O(n)。' },
    ],
  },
  '07-4-avl-tree': {
    lessonId: '07-4-avl-tree',
    guidingQuestion: '当搜索树因为插入而开始偏向一侧时，如何用局部旋转恢复平衡？',
    tagline: '平衡因子监控与 LL / RR / LR / RL 四种旋转机制',
    analogyTitle: '自动配平的天平',
    analogy:
      'AVL 树实时记录每个节点左右子树的高度差（平衡因子）。一旦高度差绝对值达到 2，就通过左旋或右旋局部重组父子关系，在保持“左小右大”的前提下压低树高。',
    whyLearn: '理解树旋转的几何不变性，便能掌握自平衡树维持 O(log n) 高度的秘诀（选学）。',
    coreSteps: [
      '插入节点后沿返回路径逐层更新祖先节点高度与平衡因子 bf = 左高 - 右高。',
      '若发现 |bf| > 1，根据失衡方向区分 LL、RR、LR、RL 四种情形。',
      '执行单旋或双旋重新挂接子树，使整棵树恢复 |bf| <= 1。',
    ],
    watchFor: '盯紧节点上 bf 数值突破 ±1 的时刻，观察旋转后哪个节点上升为新的局部根。',
    difficulty: 3,
    estimatedMinutes: 10,
    glossary: [
      { term: '平衡因子 (bf)', plain: '某节点左子树高度减去右子树高度；AVL 树要求所有节点满足 -1 <= bf <= 1。' },
      { term: '左旋 / 右旋', plain: '在不破坏中序有序性的前提下，调整局部父子层级以降低偏高一侧高度的操作。' },
    ],
  },
  '08-1-heap-and-topk': {
    lessonId: '08-1-heap-and-topk',
    guidingQuestion: '如何始终在 O(1) 时间内拿到当前最值，并用最小代价从海量数据中筛出前 k 大？',
    tagline: '完全二叉树堆的上浮下沉与 Top-k 小顶堆守门策略',
    analogyTitle: '按优先级叫号的队列',
    analogy:
      '堆并不要求整体完全有序，只需保证每个父节点优于子节点，从而让堆顶始终保持全局最值。求最大的 k 个数时，维护容量为 k 的小顶堆，堆顶便是入围门槛。',
    whyLearn: '优先队列、Top-k 筛选、任务调度与最短路径算法都直接依赖堆结构。',
    coreSteps: [
      '入堆上浮：新元素先放数组末尾，若优于父节点则与其交换，逐层向上调整。',
      '出堆下沉：取出堆顶后用末尾元素补位，与更优的子节点交换，逐层向下恢复堆序。',
      'Top-k 问题：维护大小为 k 的小顶堆，新数大于堆顶时替换堆顶并下沉。',
    ],
    watchFor: '关注上浮/下沉时的父子交换路径，理解求最大 k 个元素为何反而使用小顶堆。',
    difficulty: 2,
    estimatedMinutes: 8,
    glossary: [
      { term: '大顶堆 / 小顶堆', plain: '父节点始终不小于子节点的为大顶堆（顶为最大）；反之则为小顶堆（顶为最小）。' },
      { term: '上浮 / 下沉', plain: '插入或弹出元素后，通过沿树高方向交换来恢复堆序的 O(log n) 过程。' },
      { term: 'Top-k', plain: '在不做全量排序的前提下，从 n 个元素中高效找出最大或最小的 k 个。' },
    ],
  },
  '09-1-graph-and-traversal': {
    lessonId: '09-1-graph-and-traversal',
    guidingQuestion: '当节点之间可以任意互联甚至成环时，如何系统地表示并搜索所有可达点？',
    tagline: '邻接矩阵与邻接表联动，以及 BFS / DFS 搜索与环路防重',
    analogyTitle: '城市交通网络',
    analogy:
      '图由顶点（站点）和边（路线）构成，允许形成环路。广度优先（BFS）像水波一样按距离逐层推进；深度优先（DFS）沿一条支路探到底再回退，二者都需要 visited 集合避免绕环死循环。',
    whyLearn: '路径规划、依赖拓扑、社交关系分析与网络路由的核心模型都是图。',
    coreSteps: [
      '根据边稠密程度选用邻接矩阵（查边 O(1)）或邻接表（省空间）存储图结构。',
      'BFS 借助队列逐层扩展，在无权图中首次到达目标即对应最少边数路径。',
      'DFS 借助递归/栈深入探索；无论哪种遍历都必须在访问/入队时记录 visited。',
    ],
    watchFor: '可直接在画布上增删顶点与连边观察矩阵与邻接表联动；也可关闭 visited 观察无向环路如何陷入死循环。',
    difficulty: 2,
    estimatedMinutes: 9,
    glossary: [
      { term: '顶点 / 边', plain: '图中的实体节点称为顶点，表示两者关系的连线称为边。' },
      { term: '邻接矩阵 / 邻接表', plain: '图的两种常见存储方式：二维矩阵直观查边快，链表数组更节省稀疏图空间。' },
      { term: 'BFS / DFS', plain: '广度优先按层扩散（队列），深度优先一路到底再回溯（栈/递归）。' },
    ],
  },
  '10-1-binary-search': {
    lessonId: '10-1-binary-search',
    guidingQuestion: '有序数组里每次排除一半，为什么边界条件差一个等号就可能陷入死循环？',
    tagline: '二分折半原理、双闭与左闭右开区间不变式及边界查找',
    analogyTitle: '折半查阅有序词典',
    analogy:
      '在有序序列中检查正中间位置的值：比目标小就舍弃整个左半区间，比目标大就舍弃整个右半区间。每比较一次，候选区间规模减半。',
    whyLearn: '二分查找是 O(log n) 思维的典范，掌握区间不变式就能彻底杜绝边界错误。',
    coreSteps: [
      '明确区间定义：双闭区间 [i, j] 对应循环条件 i <= j，半开区间 [i, j) 对应 i < j。',
      '计算中点 m = i + ⌊(j - i) / 2⌋，避免 (i + j) 整数溢出。',
      '依据 nums[m] 与 target 的大小关系严格收缩边界，确保区间每轮都在变小。',
    ],
    watchFor: '留意每轮比较后灰色淘汰区间的快速扩张，以及 i、j 指针在目标不存在时的最终落点。',
    difficulty: 1,
    estimatedMinutes: 6,
    glossary: [
      { term: '区间不变式', plain: '在循环每一步开始前始终成立的约定（如“若目标存在，必在 [i, j] 内”）。' },
      { term: '左边界查找', plain: '数组存在重复元素时，定位目标值首次出现位置（或应插入位置）的二分变体。' },
    ],
  },
  '11-1-ten-sorting-algorithms': {
    lessonId: '11-1-ten-sorting-algorithms',
    guidingQuestion: '同样是把数组排成升序，不同排序思路为何在速度、内存与稳定性上截然不同？',
    tagline: '十种经典排序的直观对比、分治提速与稳定性验证',
    analogyTitle: '整理手中的扑克牌',
    analogy:
      '整理乱序元素有多种策略：逐轮把最值归位（选择/冒泡）、把新牌插进有序手牌（插入）、找基准一分为二（快排）或先拆碎再有序合并（归并）。',
    whyLearn: '排序集中体现了双指针、分治、堆与空间换时间等核心算法思想。',
    coreSteps: [
      '先对比三种基础 O(n²) 排序：选择、冒泡与插入排序，观察局部有序是如何逐步形成的。',
      '再切换 O(n log n) 主力排序：快速排序的哨兵划分与归并排序的二路合并。',
      '观察带 _A / _B 标记的相等元素，检验排序结束后它们的相对次序是否保持不变。',
    ],
    watchFor: '借助柱状图与双视图对比不同算法的比较和交换次数，重点观察快速排序的基准值划分。',
    difficulty: 1,
    estimatedMinutes: 10,
    glossary: [
      { term: '稳定性', plain: '值相等的元素（如 5_A 与 5_B）在排序后仍保持原有的先后相对顺序。' },
      { term: '基准值 (Pivot)', plain: '快速排序中用来切分左右两区的参考元素：左侧不大于它，右侧不小于它。' },
      { term: '原地排序', plain: '仅使用 O(1) 或极少额外辅助空间、直接在原数组内完成重排。' },
    ],
  },
  '12-1-divide-and-conquer': {
    lessonId: '12-1-divide-and-conquer',
    guidingQuestion: '面对复杂的大规模问题，怎样拆分成更小的同类子问题再合并结果？',
    tagline: '分、治、合三步范式：汉诺塔移动与前中序重建二叉树',
    analogyTitle: '拆分拼图再拼合',
    analogy:
      '将大问题切分为互不重叠、形式完全一致的小问题，递归求解至最简情形，再将局部结果合并为全局答案。',
    whyLearn: '理解分治范式后，二分、快排、归并以及大量树形递归题都会串联成一套统一思路。',
    coreSteps: [
      '分（Divide）：找到合适的切分点，把原问题划分为更小的同类子问题。',
      '治（Conquer）：递归求解各子问题；当规模缩至最小直接给出答案。',
      '合（Combine）：把子问题返回的结果按规则组装为原问题的解。',
    ],
    watchFor: '观看汉诺塔时，试着将上方 n - 1 个圆盘视作一个整体，理解它如何借助缓冲柱转移。',
    difficulty: 2,
    estimatedMinutes: 8,
    glossary: [
      { term: '分治', plain: '“分解问题 → 递归求解子问题 → 合并子解”的通用算法设计策略。' },
      { term: '子问题独立性', plain: '分治切分出的各子问题彼此不重叠，各自算完即可汇总。' },
    ],
  },
  '13-1-backtracking': {
    lessonId: '13-1-backtracking',
    guidingQuestion: '当问题需要找出所有合法方案时，如何在系统试错中及时止损并撤回？',
    tagline: '选择、探索、剪枝与撤销的完整回溯状态机',
    analogyTitle: '迷宫试探与标记退回',
    analogy:
      '像走迷宫或填数独一样，在当前岔路口做出一个尝试并继续深入；一旦发现违反约束立即剪枝止损，返回上一路口前撤销刚才的改动，再试下一个选项。',
    whyLearn: '排列、组合、子集与棋盘放置类问题几乎都遵循同一套回溯框架。',
    coreSteps: [
      '做出选择：在当前决策层放入一个候选元素。',
      '合法性剪枝：若当前选择已与既有状态冲突，直接跳过该整棵分支。',
      '撤销选择（Undo）：递归返回后恢复现场，保证不影响同层下一个候选。',
    ],
    watchFor: '在 N 皇后棋盘中留意冲突虚线出现时的即时剪枝，以及无路可走时上一行皇后的撤回动作。',
    difficulty: 2,
    estimatedMinutes: 9,
    glossary: [
      { term: '回溯', plain: '在解空间树中深度优先试探，遇阻或找到解后撤销当前选择继续探索其他分支。' },
      { term: '剪枝', plain: '提前判断当前路径不可能通向合法解，直接放弃展开其后续分支。' },
    ],
  },
  '14-1-dynamic-programming': {
    lessonId: '14-1-dynamic-programming',
    guidingQuestion: '为什么递归中反复出现相同的子问题？怎样把它演进成一张高效的状态转移表？',
    tagline: '从暴力递归、记忆化、二维 DP 表到一维滚动数组的四步演进',
    analogyTitle: '容量有限的背包与备忘表',
    analogy:
      '面对容量受限的物品挑选，与其反复枚举重叠组合，不如从小容量起步逐格填表：每件物品只有“不选（沿用正上方旧值）”与“选（左上方旧值加当前价值）”两种决策，取较大者即可。',
    whyLearn: '掌握这四个递进阶段，就能真正看透动态规划状态转移与空间压缩的来龙去脉。',
    coreSteps: [
      '先看暴力递归树与记忆化搜索，看清哪些重复计算被缓存剪除了。',
      '转入二维 DP 表：dp[i][c] 仅依赖上一行的 dp[i-1][c] 与 dp[i-1][c-w]。',
      '压缩为一维数组时，内层容量必须从大到小倒序遍历，防止同一物品被重复放入。',
    ],
    watchFor: '在二维 DP 表中留意指向左上与正上方的依赖箭头，并在一维阶段尝试开启“正序遍历错误”观察完全背包退化。',
    difficulty: 3,
    estimatedMinutes: 12,
    glossary: [
      { term: '重叠子问题', plain: '同一个状态 (i, c) 在递归中被多次重复求解，这是引入记忆化或填表的动因。' },
      { term: '状态转移方程', plain: '描述当前格子如何由已算出的前置格子推导出来的递推关系。' },
      { term: '滚动数组', plain: '利用当前行仅依赖上一行的特性，用一维数组倒序覆盖以降低空间复杂度。' },
    ],
  },
  '15-1-greedy': {
    lessonId: '15-1-greedy',
    guidingQuestion: '每一步都只挑当下最划算的选项，什么时候能得到全局最优，什么时候会失败？',
    tagline: '贪心选择策略的适用边界与典型反例验证',
    analogyTitle: '按最大面额找零',
    analogy:
      '在常规货币面额下，每次挑不超过余额的最大钞票总能使张数最少；但若硬币面额改为 [1, 3, 4] 凑 6 元，只顾眼前的 4+1+1 反而输给了 3+3。',
    whyLearn: '贪心实现简单高效，但学会用反例检验其正确性比写代码本身更重要。',
    coreSteps: [
      '明确每一步的局部最优度量标准（如单位重量价值最高或面额最大）。',
      '做出决策后直接推进子问题，不回头反悔，也不维护全局状态表。',
      '验证贪心选择性质：切换“硬币找零失效反例”对比局部最优与全局最优的分歧。',
    ],
    watchFor: '对比分数背包（贪心成立）与硬币反例 [1, 3, 4] 凑 6（贪心失效）的结果差异。',
    difficulty: 2,
    estimatedMinutes: 7,
    glossary: [
      { term: '贪心选择', plain: '每一步仅依据当前状态选取局部最优解，不再回溯调整。' },
      { term: '反例验证', plain: '构造一组具体输入证明贪心解劣于真实最优解，从而确认应改用 DP 或搜索。' },
    ],
  },
};

export function getBeginnerGuide(lessonId: string): BeginnerLessonGuide {
  return (
    BEGINNER_GUIDES[lessonId] ?? {
      lessonId,
      guidingQuestion: '这一算法在每一步是如何更新数据结构状态的？',
      tagline: '结合动态演示与代码行同步理解执行过程',
      analogyTitle: '直观理解',
      analogy: '先通过单步播放观察数据结构的状态变化与下方说明，建立直觉后再对照右侧代码实现。',
      whyLearn: '建立清晰的状态演进模型有助于掌握算法的核心逻辑。',
      coreSteps: [
        '观察图示中高亮元素的状态变化与指针移动。',
        '结合图注说明理解每一步操作的目的。',
        '打开对照代码将视觉动作与代码语句逐行对应。',
      ],
      watchFor: '关注蓝色（比较）与橙色（交换/更新）元素在每一步的转移。',
      difficulty: 1,
      estimatedMinutes: 6,
      glossary: [
        { term: '时间复杂度', plain: '描述数据规模增长时操作次数的增长趋势。' },
        { term: '单步推演', plain: '逐帧观察算法状态变化，便于定位关键转折点。' },
      ],
    }
  );
}
