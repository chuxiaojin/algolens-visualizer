void hanoi(int i, char src, char buf, char tar) {
    if (i == 1) { move(src, tar); return; }
    hanoi(i - 1, src, tar, buf);
    move(src, tar);
    hanoi(i - 1, buf, src, tar);
}