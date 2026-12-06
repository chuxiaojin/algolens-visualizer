vector<uint8_t> encodeUTF8(uint32_t cp) {
    if (cp <= 0x7F) return { (uint8_t)cp };
    if (cp <= 0x7FF) return { 0xC0 | (cp >> 6), 0x80 | (cp & 0x3F) };
    if (cp <= 0xFFFF) return { 0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F) };
    return { 0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F) };
}