void preOrder(TreeNode root) {
    if (root == null) return;
    res.add(root.val);
    preOrder(root.left);
    preOrder(root.right);
}