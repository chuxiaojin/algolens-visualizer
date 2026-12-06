def binary_search(nums: list[int], target: int) -> int:
    i, j = 0, len(nums) - 1
    while i <= j:
        m = i + (j - i) // 2
        if nums[m] < target: i = m + 1
        elif nums[m] > target: j = m - 1
        else: return m
    return -1