function preOrder(root) {
    if (!root) return;
    res.push(root.val);
    preOrder(root.left);
    preOrder(root.right);
}