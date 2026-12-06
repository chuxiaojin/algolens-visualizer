byte[] encodeUTF8(int cp) {
    if (cp <= 0x7F) return new String(Character.toChars(cp)).getBytes();
    if (cp <= 0x7FF) return new String(Character.toChars(cp)).getBytes();
    if (cp <= 0xFFFF) return new String(Character.toChars(cp)).getBytes();
    return new String(Character.toChars(cp)).getBytes();
}