from math import isqrt


def is_witness(base: int, n: int) -> bool:
    """One round of the Miller-Rabin test. True means: this base proves that n is composite."""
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

    # For most composite numbers, almost every base is a witness. Trying ordinary composite numbers
    # would take far too long. Products of two primes p and q = 2 * p - 1 are different: between
    # 1/6 and 1/4 of all bases are not witnesses. So about 1 product in 94 passes three bases,
    # and we try many products.
    #
    # Why: write p = k + 1 and q = 2 * k + 1. Then n - 1 = k * (2 * k + 3) is a multiple of
    # p - 1 = k. A base to the power n - 1 is therefore always 1 modulo p, and it is 1 or -1
    # modulo q. An ordinary composite number has no such pattern.

    # n is a little more than 2 * k * k, so this k gives the first n with enough bits.
    # k must be a multiple of 6. If not, 2 or 3 divides p or q.
    k = 6 * (isqrt(2 ** (bits - 2)) // 6 + 1)
    while True:
        p = k + 1
        q = 2 * k + 1
        # Look for two primes first, because this check is quick. One round with base 2 is enough:
        # if it is wrong about p or q, the product is still composite, and it is tested below.
        if not is_witness(2, p) and not is_witness(2, q):
            n = p * q
            if not any(is_witness(base, n) for base in bases):
                return n.to_bytes(8, "big")
        k += 6
