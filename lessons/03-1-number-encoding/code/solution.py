def to_twos_complement(num: int) -> str:
    mag = abs(num)
    if num >= 0: return format(num, '08b')
    ones = (~mag) & 0xFF
    twos = (ones + 1) & 0xFF
    return format(twos, '08b')