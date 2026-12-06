def max_capacity(ht: list[int]) -> int:
    i, j, res = 0, len(ht) - 1, 0
    while i < j:
        res = max(res, min(ht[i], ht[j]) * (j - i))
        if ht[i] < ht[j]: i += 1
        else: j -= 1
    return res