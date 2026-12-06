def insert(root, num):
    if not root: return TreeNode(num)
    if num < root.val: root.left = insert(root.left, num)
    elif num > root.val: root.right = insert(root.right, num)
    return root
def remove(root, num):
    if not root: return None
    if num < root.val: root.left = remove(root.left, num)
    elif num > root.val: root.right = remove(root.right, num)
    else:
        if not root.left or not root.right: return root.left or root.right
        tmp = root.right
        while tmp.left: tmp = tmp.left
        root.val = tmp.val
        root.right = remove(root.right, tmp.val)
    return root