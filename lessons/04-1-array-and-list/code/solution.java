void insert(int[] nums, int num, int index) {
    for (int i = nums.length - 1; i > index; i--) {
        nums[i] = nums[i - 1];
    }
    nums[index] = num;
}