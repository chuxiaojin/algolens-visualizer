function encodeUTF8(ch) {
    const bytes = Array.from(new TextEncoder().encode(ch));
    if (bytes.length === 1) return bytes;
    if (bytes.length === 2) return bytes;
    if (bytes.length === 3) return bytes;
    return bytes;
}