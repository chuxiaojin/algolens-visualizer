function backtrack(row, n) {
    if (row === n) { res.push([...board]); return; }
    for (let col = 0; col < n; col++) {
        if (hasConflict(row, col)) continue;
        placeQueen(row, col);
        backtrack(row + 1, n);
        removeQueen(row, col);
    }
}