function insertNode(n0, P) {
    const n1 = n0.next;
    P.next = n1;
    n0.next = P;
}