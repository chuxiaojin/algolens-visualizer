def put(self, key: int, val: str):
    if self.load_factor() > 0.75: self.extend()
    base = self.hash_func(key); index = base; step = 0
    while self.buckets[index] not in (None, self.TOMBSTONE):
        if self.buckets[index].key == key: self.buckets[index].val = val; return
        step += 1; index = (index + 1) % self.capacity
    self.buckets[index] = Pair(key, val)
def remove_at(self, index: int):
    self.buckets[index] = self.TOMBSTONE