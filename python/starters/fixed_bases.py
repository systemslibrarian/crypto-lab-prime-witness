def is_witness(base: int, n: int) -> bool:
    """One round of the Miller-Rabin test, as in the Witness stepper on the page.

    True means: this base proves that n is composite, so the test refuses n.
    False means: this base is not a witness. n can still be prime or composite.
    """
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    x = pow(base, d, n)
    if x == 1 or x == n - 1:
        return False
    for _ in range(s - 1):
        x = x * x % n
        if x == n - 1:
            return False
    return True


def build_input(oracle) -> bytes:
    info = oracle.info()
    bases, bits = info["bases"], info["bits"]
    print("listed bases:", bases, "  size in bits:", bits)

    # TODO: find a composite number n of this size for which no listed base is a witness.
    # For now n is the smallest odd number of this size, and every listed base is a witness.
    n = 2 ** (bits - 1) + 1
    for base in bases:
        print("base", base, "is a witness:", is_witness(base, n))

    # Return the number as 8 bytes, with the largest part first ("big").
    return n.to_bytes(8, "big")
