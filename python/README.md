# Prime Witness Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-prime-witness/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/fixed_bases.py` and read it. It already contains one round of the Miller-Rabin test.
2. Run it. Its number is refused, so it wins no games yet.

   ```sh
   python3 run_game.py starters/fixed_bases.py
   ```

3. Change the program until it wins.

On Windows, type `py` instead of `python3`.

## The exercise

| File | Your program receives | It must return |
| --- | --- | --- |
| `fixed_bases.py` | `oracle.info()["bases"]`, three listed bases, and `oracle.info()["bits"]`, a size in bits | a composite number of that size, as bytes |

Every game picks three new bases from 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37 and 41, and a new size
from 50 to 61 bits. You win when all three things are true:

1. Your number has exactly the size that this game asks for.
2. None of the three listed bases is a witness, so the test accepts your number.
3. One of up to 40 fresh random bases is a witness. This proves that your number is composite.

You may call `oracle.info()` up to 8 times per game, and you return one number. Turn the number `n`
into bytes with `n.to_bytes(8, "big")`.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the oracle.
The secret values stay in the other process. Your program may use 4 seconds for each game. An error, a
broken rule or more time than that ends the whole run, and the stopped game is not a win and not a loss.

## A hint

Open "Defeat fixed bases" on the page and run the fixed list for ψ₁₂ and ψ₁₃. Under each table you
see the number as a product of two factors. How are the two factors related?

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: one worked answer. Try it yourself first.
- `oracle.py`: the test with listed bases, the test with random bases, and the rules of the game.
- `run_game.py`: plays the games and counts the wins.
- `labkit/separate_process.py`: runs your program in its own process.
- `labkit/`: small helper functions. You do not need to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

The test here is a small teaching program. Real software should use a maintained and reviewed
library, and that library should pick its bases at random or use a proven method.
