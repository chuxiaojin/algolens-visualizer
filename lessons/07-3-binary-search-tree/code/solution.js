function insert(root, num) {
    if (!root) return { val: num, left: null, right: null };
    if (num < root.val) root.left = insert(root.left, num);
    else if (num > root.val) root.right = insert(root.right, num);
    return root;
}
function remove(root, num) {
    if (!root) return null;
    if (num < root.val) root.left = remove(root.left, num);
    else if (num > root.val) root.right = remove(root.right, num);
    else {
        if (!root.left || !root.right) return root.left || root.right;
        let tmp = root.right;
        while (tmp.left) tmp = tmp.left;
        root.val = tmp.val;
        root.right = remove(root.right, tmp.val);
    }
    return root;
}