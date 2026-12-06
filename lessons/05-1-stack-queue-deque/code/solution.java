void push(int num) {
    if (queSize == capacity) return;
    int rear = (front + queSize) % capacity;
    nums[rear] = num;
    queSize++;
}
int pop() {
    int num = nums[front];
    front = (front + 1) % capacity;
    queSize--;
    return num;
}