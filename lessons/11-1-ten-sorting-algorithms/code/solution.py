def partition(nums: list[int], left: int, right: int) -> int:
    i, j = left, right
    while i < j:
        while i < j and nums[j] >= nums[left]: j -= 1
        while i < j and nums[i] <= nums[left]: i += 1
        nums[i], nums[j] = nums[j], nums[i]
    nums[i], nums[left] = nums[left], nums[i]
    return i