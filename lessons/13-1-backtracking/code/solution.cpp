void backtrack(int row, int n, vector<string>& state) {
    if (row == n) { res.push_back(state); return; }
    for (int col = 0; col < n; col++) {
        if (hasConflict(row, col)) continue;
        placeQueen(row, col);
        backtrack(row + 1, n, state);
        removeQueen(row, col);
    }
}