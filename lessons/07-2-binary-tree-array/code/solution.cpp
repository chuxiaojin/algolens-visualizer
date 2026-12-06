// 下标从 0 开始的二叉树数组映射关系
int left(int i)   { return 2 * i + 1; }
int right(int i)  { return 2 * i + 2; } // 右子索引 2i+2
int parent(int i) { return (i - 1) / 2; }