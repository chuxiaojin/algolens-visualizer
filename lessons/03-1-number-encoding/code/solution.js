function toTwosComplement(num) {
    const mag = Math.abs(num);
    if (num >= 0) return num & 0xff;
    const ones = (~mag) & 0xff;
    const twos = (ones + 1) & 0xff;
    return twos;
}