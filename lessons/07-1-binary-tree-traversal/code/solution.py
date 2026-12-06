def pre_order(root: TreeNode | None):
    if root is None: return
    res.append(root.val)
    pre_order(root.left)
    pre_order(root.right)