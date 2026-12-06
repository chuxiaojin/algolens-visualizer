function partition(nums, left, right) {
    let i = left, j = right;
    while (i < j) {
        while (i < j && nums[j] >= nums[left]) j--;
        while (i < j && nums[i] <= nums[left]) i++;
        [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    [nums[i], nums[left]] = [nums[left], nums[i]];
    return i;
}