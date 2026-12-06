void backtrack(int row, int n) {
    if (row == n) { res.add(copyBoard()); return; }
    for (int col = 0; col < n; col++) {
        if (hasConflict(row, col)) continue;
        placeQueen(row, col);
        backtrack(row + 1, n);
        removeQueen(row, col);
    }
}