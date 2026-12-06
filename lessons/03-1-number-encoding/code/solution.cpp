int8_t toTwosComplement(int num) {
    uint8_t mag = abs(num);
    if (num >= 0) return mag;
    uint8_t ones = ~mag;
    uint8_t twos = ones + 1;
    return (int8_t)twos;
}