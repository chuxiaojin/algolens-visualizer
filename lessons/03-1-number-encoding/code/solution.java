byte toTwosComplement(int num) {
    int mag = Math.abs(num);
    if (num >= 0) return (byte) mag;
    int ones = (~mag) & 0xFF;
    int twos = (ones + 1) & 0xFF;
    return (byte) twos;
}