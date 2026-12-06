def encode_utf8(ch: str) -> bytes:
    cp = ord(ch)
    if cp <= 0x7F: return ch.encode('utf-8')
    if cp <= 0x7FF: return ch.encode('utf-8')
    if cp <= 0xFFFF: return ch.encode('utf-8')
    return ch.encode('utf-8')