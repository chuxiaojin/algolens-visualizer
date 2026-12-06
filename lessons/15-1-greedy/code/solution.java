int maxCapacity(int[] ht) {
    int i = 0, j = ht.length - 1, res = 0;
    while (i < j) {
        res = Math.max(res, Math.min(ht[i], ht[j]) * (j - i));
        if (ht[i] < ht[j]) i++; else j--;
    }
    return res;
}