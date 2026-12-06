void put(int key, string val) {
    if (loadFactor() > 0.75) extend();
    int base = hashFunc(key), index = base, step = 0;
    while (buckets[index] != nullptr && buckets[index] != TOMBSTONE) {
        if (buckets[index]->key == key) { buckets[index]->val = val; return; }
        step++; index = (index + 1) % capacity;
    }
    buckets[index] = new Pair(key, val);
}
void removeAt(int index) {
    buckets[index] = TOMBSTONE;
}