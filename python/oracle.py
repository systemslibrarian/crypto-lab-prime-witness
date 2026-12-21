"""The Prime Witness game: a primality test that always uses three announced bases.

Every game picks three bases and a size in bits, and tells you both. Your job is to return a
composite number of that size that the test accepts. The same test with fresh random bases
must still refuse your number.

This file is a separate Python version of the game on the page. It uses only the Python
standard library.
"""

import secrets
from collections import namedtuple

EXERCISES = ("fixed-bases",)
INFO_LIMIT = 8
THIRTEEN_BASES = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41)
LISTED_BASES = 3
MIN_BITS, MAX_BITS = 50, 61
RANDOM_ROUNDS = 40
MAX_ANSWER_BYTES = 16

Test = namedtuple("Test", "bases bits")
Evaluation = namedtuple("Evaluation", "right_size passes_listed_bases refused_by_random_bases listed_witness random_witness")
Result = namedtuple("Result", "won title detail")


def is_witness(base, number):
    """One Miller-Rabin round. True means: this base proves that the number is composite."""
    if number % 2 == 0:
        return number != 2
    # Write number - 1 as 2 ** twos * odd, and square base ** odd again and again.
    twos = ((number - 1) & -(number - 1)).bit_length() - 1
    value = pow(base, (number - 1) >> twos, number)
    if value == 1:
        return False
    for _ in range(twos):
        if value == number - 1:
            return False
        value = pow(value, 2, number)
    return True


def random_witness(number):
    """The fixed version: try fresh random bases. Return the first witness, or None."""
    for _ in range(RANDOM_ROUNDS):
        base = 2 + secrets.randbelow(number - 3)
        if is_witness(base, number):
            return base
    return None


def draw_test():
    """Three different bases and a size, picked at random for one game."""
    bases = secrets.SystemRandom().sample(THIRTEEN_BASES, LISTED_BASES)
    return Test(tuple(sorted(bases)), MIN_BITS + secrets.randbelow(MAX_BITS - MIN_BITS + 1))


def evaluate(number, test):
    """Look at each win condition on its own."""
    right_size = number.bit_length() == test.bits
    if number <= max(test.bases):  # Too small: a base must be smaller than the number.
        return Evaluation(right_size, False, False, None, None)
    listed = next((base for base in test.bases if is_witness(base, number)), None)
    found = random_witness(number)
    return Evaluation(right_size, listed is None, found is not None, listed, found)


def judge(number, test):
    """Check one answer and name the first thing that went wrong."""
    result = evaluate(number, test)
    names = f"{', '.join(map(str, test.bases[:-1]))} and {test.bases[-1]}"
    if not result.right_size:
        return Result(False, "Wrong size", f"your number has {number.bit_length()} bits, but this game needs exactly {test.bits} bits")
    if not result.passes_listed_bases:
        return Result(False, "The test refused your number", f"base {result.listed_witness} is a witness, and none of the listed bases {names} may be one")
    if not result.refused_by_random_bases:
        return Result(False, "Your number looks prime", f"none of {RANDOM_ROUNDS} fresh random bases is a witness either, and you need a composite number")
    return Result(True, "The test accepted a composite number", f"none of the listed bases {names} is a witness, but the random base {result.random_witness} is one")


class Game:
    """One fresh game. Your program receives this object as `oracle`."""

    def __init__(self, exercise, test=None):
        if exercise not in EXERCISES:
            raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
        self._test = test or draw_test()
        self._calls = 0

    def info(self, *arguments):
        """The three listed bases and the size of the number in bits."""
        self._calls += 1
        if self._calls > INFO_LIMIT:
            raise RuntimeError(f"this game allows at most {INFO_LIMIT} calls to info()")
        # As on the page, None and an empty list count as nothing.
        if len(arguments) > 1 or (arguments and arguments[0] not in (None, [], ())):
            raise TypeError("call oracle.info() with nothing between the parentheses")
        return {"bases": list(self._test.bases), "bits": self._test.bits}

    def finish(self, answer):
        if not isinstance(answer, (bytes, bytearray, memoryview)):
            raise TypeError('build_input(oracle) must return your number as bytes: return n.to_bytes(8, "big")')
        answer = bytes(answer)
        if not 1 <= len(answer) <= MAX_ANSWER_BYTES:
            raise ValueError(f"build_input(oracle) must return 1 to {MAX_ANSWER_BYTES} bytes, but it returned {len(answer)}")
        return judge(int.from_bytes(answer, "big"), self._test)


def create_game(exercise):
    return Game(exercise)
