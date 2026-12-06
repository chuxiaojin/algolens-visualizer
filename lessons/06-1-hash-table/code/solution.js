function put(key, val) {
    if (loadFactor() > 0.75) extend();
    let base = hashFunc(key), index = base, step = 0;
    while (buckets[index] !== null && buckets[index] !== TOMBSTONE) {
        if (buckets[index].key === key) { buckets[index].val = val; return; }
        step++; index = (index + 1) % capacity;
    }
    buckets[index] = { key, val };
}
function removeAt(index) {
    buckets[index] = TOMBSTONE;
}