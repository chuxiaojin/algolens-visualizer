void preOrder(TreeNode* root) {
    if (root == nullptr) return;
    res.push_back(root->val);
    preOrder(root->left);
    preOrder(root->right);
}