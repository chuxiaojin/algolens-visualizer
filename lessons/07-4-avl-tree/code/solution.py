def rotate(node):
    bf = balance_factor(node)
    if bf > 1:
        if balance_factor(node.left) >= 0: return right_rotate(node)
        node.left = left_rotate(node.left)
        return right_rotate(node)
    if bf < -1:
        if balance_factor(node.right) <= 0: return left_rotate(node)
        node.right = right_rotate(node.right)
        return left_rotate(node)
    return node