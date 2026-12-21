"""Checks for the take-home kit. Run from this folder's parent: python3 -m unittest discover -s tests"""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True

import oracle  # noqa: E402
import run_game  # noqa: E402

FIXTURE = json.loads((ROOT / "fixtures" / "fixed-bases.json").read_text(encoding="utf-8"))
EXERCISE = "fixed-bases"


def rules_of(answer):
    return oracle.Test(tuple(answer["bases"]), answer["bits"])


def answer_with(right_size, passes_listed_bases, refused_by_random_bases):
    """The fixture's answer with exactly these three properties."""
    wanted = (right_size, passes_listed_bases, refused_by_random_bases)
    return next(
        answer for answer in FIXTURE["answers"]
        if (answer["right_size"], answer["passes_listed_bases"], answer["refused_by_random_bases"]) == wanted
    )


def finish(answer):
    """Play one game with the fixture's bases, size and number."""
    number = int(answer["number"])
    return oracle.Game(EXERCISE, rules_of(answer)).finish(number.to_bytes(16, "big"))


class MillerRabinTests(unittest.TestCase):
    def test_published_vectors_for_one_round_are_reproduced(self):
        self.assertEqual(len(FIXTURE["one_round"]), 44)
        for row in FIXTURE["one_round"]:
            self.assertIs(oracle.is_witness(row["base"], row["n"]), row["witness"], row)

    def test_published_composites_pass_their_prime_bases_and_not_the_next_one(self):
        self.assertEqual(len(FIXTURE["smallest_composites"]), 10)
        for row in FIXTURE["smallest_composites"]:
            number, count = int(row["n"]), row["prime_bases_passed"]
            found = [oracle.is_witness(base, number) for base in oracle.THIRTEEN_BASES[:count + 1]]
            self.assertEqual(found, [False] * count + [True] * (len(found) - count), number)
            self.assertIsNotNone(oracle.random_witness(number), number)

    def test_the_fixture_answers_get_the_decisions_of_gmpy2_and_openssl(self):
        self.assertEqual(len(FIXTURE["answers"]), 10)
        for answer in FIXTURE["answers"]:
            result = oracle.evaluate(int(answer["number"]), rules_of(answer))
            for name in ("right_size", "passes_listed_bases", "refused_by_random_bases", "listed_witness"):
                self.assertEqual(getattr(result, name), answer[name], (answer["note"], name))


class GameTests(unittest.TestCase):
    def test_each_win_condition_matters_on_its_own(self):
        rows = (
            (answer_with(True, True, True), True, "The test accepted a composite number"),
            (answer_with(False, True, True), False, "Wrong size"),
            (answer_with(True, False, True), False, "The test refused your number"),
            (answer_with(True, True, False), False, "Your number looks prime"),
        )
        for answer, won, title in rows:
            result = finish(answer)
            self.assertEqual((result.won, result.title), (won, title), answer["note"])
        self.assertIn("32 bits, but this game needs exactly 50 bits", finish(rows[1][0]).detail)
        self.assertIn("base 29 is a witness", finish(rows[2][0]).detail)

    def test_tiny_and_even_numbers_never_win(self):
        test = oracle.Test((2, 3, 5), 57)
        for number in (0, 1, 2, 5, 2 ** 56, 2 ** 57 - 2, 2 ** 128 - 1):
            self.assertFalse(oracle.Game(EXERCISE, test).finish(number.to_bytes(16, "big")).won, number)

    def test_every_game_draws_new_bases_and_a_new_size(self):
        draws = [oracle.draw_test() for _ in range(400)]
        for test in draws:
            self.assertEqual(len(set(test.bases)), 3)
            self.assertEqual(sorted(test.bases), list(test.bases))
        self.assertEqual({base for test in draws for base in test.bases}, set(oracle.THIRTEEN_BASES))
        self.assertEqual({test.bits for test in draws}, set(range(50, 62)))
        self.assertGreater(len(set(draws)), 300)

        number = int(answer_with(True, True, True)["number"])
        self.assertEqual(len({oracle.random_witness(number) for _ in range(5)}), 5)
        # One random base alone would often miss this number. Forty never do.
        self.assertNotIn(None, [oracle.random_witness(number) for _ in range(100)])

    def test_info_gives_the_bases_and_the_size(self):
        game = oracle.Game(EXERCISE, oracle.Test((5, 13, 31), 57))
        self.assertEqual(game.info(), {"bases": [5, 13, 31], "bits": 57})
        self.assertEqual(set(oracle.create_game(EXERCISE).info()), {"bases", "bits"})
        self.assertEqual((oracle.INFO_LIMIT, oracle.RANDOM_ROUNDS, oracle.MAX_ANSWER_BYTES), (8, 40, 16))
        for nothing in (None, [], ()):
            self.assertEqual(game.info(nothing), game.info())

    def test_wrong_answers_and_extra_calls_stop_the_game(self):
        for wrong in (None, "72086402487993211", 72086402487993211, (1, 2), True):
            with self.assertRaises(TypeError):
                oracle.create_game(EXERCISE).finish(wrong)
        for length in (0, 17):
            with self.assertRaises(ValueError):
                oracle.create_game(EXERCISE).finish(bytes(length))
        for wrong in ((5,), (0,), ("",), (b"",), (None, None)):
            with self.assertRaisesRegex(TypeError, "nothing between the parentheses"):
                oracle.create_game(EXERCISE).info(*wrong)
        game = oracle.create_game(EXERCISE)
        for _ in range(oracle.INFO_LIMIT):
            game.info()
        with self.assertRaises(RuntimeError):
            game.info()
        with self.assertRaises(ValueError):
            oracle.create_game("other")


class ProgramTests(unittest.TestCase):
    def test_a_program_gets_only_info_and_a_caught_error_still_ends_the_game(self):
        def build_input(oracle):
            self.assertEqual([name for name in dir(oracle) if not name.startswith("_")], ["info"])
            try:
                oracle.info(5)
            except TypeError:
                pass
            return bytes(8)

        with self.assertRaisesRegex(TypeError, "nothing between the parentheses"):
            run_game.play(build_input, EXERCISE)

    def test_a_program_that_calls_exit_is_an_error(self):
        def build_input(oracle):
            raise SystemExit

        with self.assertRaisesRegex(RuntimeError, "return an answer instead"):
            run_game.play(build_input, EXERCISE)

    def test_every_kind_of_bytes_is_read_alike(self):
        answer = answer_with(True, True, True)
        number = int(answer["number"]).to_bytes(16, "big")
        for value in (number, bytearray(number), memoryview(number), memoryview(number).cast("H"), number.lstrip(bytes(1))):
            self.assertTrue(oracle.Game(EXERCISE, rules_of(answer)).finish(value).won)
        with self.assertRaisesRegex(ValueError, "returned 32"):  # 16 items, but 32 bytes
            oracle.create_game(EXERCISE).finish(memoryview(bytes(32)).cast("H"))

    def test_the_solution_wins_and_the_control_finds_only_primes(self):
        path = ROOT / "solutions" / "fixed_bases.py"
        text = path.read_text(encoding="utf-8")
        self.assertEqual(text.count("n = p * q"), 1)
        with tempfile.TemporaryDirectory() as folder:
            control = Path(folder) / "control.py"
            control.write_text(text.replace("n = p * q", "n = 2 ** (bits - 1) + k + 3"), encoding="utf-8")
            for program, title in ((path, "The test accepted a composite number"), (control, "Your number looks prime")):
                start = run_game.load_program(program)
                for _ in range(10):
                    self.assertEqual(run_game.play(start(), EXERCISE).title, title)

    def test_the_command_line_counts_the_wins(self):
        for folder, line in (("solutions", "fixed-bases: 2/2 wins"), ("starters", "fixed-bases: 0/2 wins")):
            command = [sys.executable, "-B", str(ROOT / "run_game.py"), str(ROOT / folder / "fixed_bases.py"), "--trials", "2"]
            done = subprocess.run(command, capture_output=True, text=True, check=True)
            self.assertIn(line, done.stdout)


if __name__ == "__main__":
    unittest.main()
