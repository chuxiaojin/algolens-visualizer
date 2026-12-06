TreeNode insert(TreeNode root, int num) {
    if (root == null) return new TreeNode(num);
    if (num < root.val) root.left = insert(root.left, num);
    else if (num > root.val) root.right = insert(root.right, num);
    return root;
}
TreeNode remove(TreeNode root, int num) {
    if (root == null) return null;
    if (num < root.val) root.left = remove(root.left, num);
    else if (num > root.val) root.right = remove(root.right, num);
    else {
        if (root.left == null || root.right == null) return root.left != null ? root.left : root.right;
        TreeNode tmp = root.right;
        while (tmp.left != null) tmp = tmp.left;
        root.val = tmp.val;
        root.right = remove(root.right, tmp.val);
    }
    return root;
}