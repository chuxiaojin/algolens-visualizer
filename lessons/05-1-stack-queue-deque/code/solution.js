function push(num) {
    if (queSize === capacity) return;
    const rear = (front + queSize) % capacity;
    nums[rear] = num;
    queSize++;
}
function pop() {
    const num = nums[front];
    front = (front + 1) % capacity;
    queSize--;
    return num;
}