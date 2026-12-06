def push(self, num: int):
    if self.size == self.capacity: return
    rear = (self.front + self.size) % self.capacity
    self.nums[rear] = num
    self.size += 1
def pop(self) -> int:
    num = self.nums[self.front]
    self.front = (self.front + 1) % self.capacity
    self.size -= 1
    return num