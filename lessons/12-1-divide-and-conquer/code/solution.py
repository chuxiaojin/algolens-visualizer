def hanoi(i: int, src: str, buf: str, tar: str):
    if i == 1:
        move(src, tar); return
    hanoi(i - 1, src, tar, buf)
    move(src, tar)
    hanoi(i - 1, buf, src, tar)