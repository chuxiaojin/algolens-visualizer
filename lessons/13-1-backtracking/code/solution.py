def backtrack(row: int, n: int):
    if row == n:
        res.append(board.copy()); return
    for col in range(n):
        if has_conflict(row, col): continue
        place_queen(row, col)
        backtrack(row + 1, n)
        remove_queen(row, col)