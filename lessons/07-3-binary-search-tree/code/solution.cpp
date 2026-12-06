TreeNode* insert(TreeNode* root, int num) {
    if (!root) return new TreeNode(num);
    if (num < root->val) root->left = insert(root->left, num);
    else if (num > root->val) root->right = insert(root->right, num);
    return root;
}
TreeNode* remove(TreeNode* root, int num) {
    if (!root) return nullptr;
    if (num < root->val) root->left = remove(root->left, num);
    else if (num > root->val) root->right = remove(root->right, num);
    else {
        if (!root->left || !root->right) return root->left ? root->left : root->right;
        TreeNode* tmp = root->right;
        while (tmp->left) tmp = tmp->left;
        root->val = tmp->val;
        root->right = remove(root->right, tmp->val);
    }
    return root;
}