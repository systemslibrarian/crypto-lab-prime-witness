import 'crypto-lab-hidden-bit/experiments/style.css';
import {
  mountStudentWorkspace,
  type StudentExercise,
  type StudentWorkspace,
} from 'crypto-lab-hidden-bit/experiments';

import fixedBasesSolution from '../python/solutions/fixed_bases.py?raw';
import fixedBasesStarter from '../python/starters/fixed_bases.py?raw';
import { INFO_LIMIT, MAX_BITS, MIN_BITS, RANDOM_ROUNDS, createFixedBasesChallenge } from './challenge/fixed-bases';

/** The shared panel can also run JavaScript. This lab offers Python only, so this is never shown. */
const UNUSED_JAVASCRIPT = 'async function attack() { return new Uint8Array(8); }';

const API_HINT =
  'def build_input(oracle) -> bytes. Call oracle.info() with nothing between the parentheses. It returns a dictionary with "bases", a list of three bases, and "bits", the size that your number must have.';

export const fixedBases: StudentExercise<bigint> = {
  id: 'fixed-bases',
  label: 'Fool a fixed list of bases',
  description:
    'A composite number is a whole number above 1 that is not prime. A witness is a base that proves that a number is composite. The test in this game uses a fixed list of three bases, and you know the list before you choose your number.',
  inputHint:
    'Return one number as bytes. If your number is n, return n.to_bytes(8, "big"). That gives 8 bytes with the largest part first.',
  apiHint: API_HINT,
  metric: {
    kind: 'build',
    explanation:
      'Success is the share of fresh games you won. A game counts as won only when your number has the right size, none of the listed bases is a witness, and a random base is a witness. The result is about this lab’s test with three listed bases. It says nothing about the test in a real library.',
  },
  card: {
    construction:
      'This is the lab’s own Miller–Rabin test with a short, fixed list of three bases. It accepts a number when none of the three is a witness. The better version is the same test with fresh random bases.',
    game:
      'You receive three bases and a size in bits. Return a composite number of exactly that size that the test accepts. Then the same number is tested with fresh random bases, and one of them must be a witness.',
    budget: `Reading the bases and the size is free, and you may do it up to ${INFO_LIMIT} times. You get one answer per game.`,
    predict:
      'Suppose that three bases in four are witnesses for your composite numbers, and one in four is not. Before you run anything, work out how many numbers you must try, on average, until none of the three listed bases is a witness.',
    notes: [
      'Hint: open the tab “Defeat fixed bases” and run the fixed list for ψ₁₂ and ψ₁₃. Under each table you see the number as a product of two factors. How are the two factors related? Your program stays here while you look.',
      'If your search is too slow, check first that both factors are prime. Test the product only then.',
    ],
    links: [
      { href: 'https://doi.org/10.1016/0022-314x(80)90084-0', label: 'Rabin (1980): Probabilistic algorithm for testing primality' },
      { href: 'https://doi.org/10.6028/NIST.FIPS.186-5', label: 'FIPS 186-5 (2023): Digital Signature Standard' },
    ],
  },
  starter: UNUSED_JAVASCRIPT,
  python: { starter: fixedBasesStarter, apiHint: API_HINT },
  worked: {
    source: UNUSED_JAVASCRIPT,
    pythonSource: fixedBasesSolution,
    title: 'Multiply two related primes, and try many pairs',
    prediction: 'Every fresh game is won: 100% success.',
    explanation:
      `The program looks for two primes p and q with q = 2p − 1 and multiplies them. For such a product, between 1/6 and 1/4 of all bases are not witnesses. With exactly 1/4 you would need 4 × 4 × 4 = 64 products on average. The true share is often smaller, so about 1 product in 94 passes three bases. The program knows the three bases, so it tests the products itself and returns the first one that passes. The test with random bases picks its bases after you have chosen your number, so you cannot prepare for them. For a composite number, each random base is a witness with a chance of at least 3/4. The chance that none of ${RANDOM_ROUNDS} random bases is a witness is below 1 in 10²⁴.`,
  },
  createGame: () => createFixedBasesChallenge(),
};

export function mountPrimeWitnessChallenge(panel: HTMLElement): StudentWorkspace {
  panel.classList.add('student-workspace');
  return mountStudentWorkspace(panel, {
    exercises: [fixedBases],
    kind: 'Build',
    level: 'Intermediate',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    goal: 'Build a composite number that this lab’s Miller–Rabin test accepts for three bases that you know in advance.',
    intro:
      'The tab “Defeat fixed bases” shows published composite numbers that pass a fixed list of bases. Here you write a Python program that finds such a number itself, and you measure how often it works. Every game names three bases and a size, and your program returns one composite number that the test accepts. The same number is then tested with fresh random bases, and they must refuse it.',
    rules:
      `Every game picks three new bases from the first thirteen primes (2 to 41) and a new size from ${MIN_BITS} to ${MAX_BITS} bits. You win a game when your number has exactly that size, none of the three listed bases is a witness, and one of up to ${RANDOM_ROUNDS} fresh random bases is a witness. That last witness proves that your number is composite. An exception, a wrong return type or a timeout stops the run as an error. It is never counted as a win.`,
    runtimeHint:
      'Every game starts your program again from the beginning, with new bases and a new size. Your Python runs inside this page, in a separate worker. A program that needs more than 4 seconds for one game is stopped, and the next run starts clean.',
    traceHint:
      'This shows what your program received and what the test said about your number.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Write down how many numbers you expect to try before one passes all three bases.',
        'Run the starter without changing it. Read which base is a witness for its number.',
        'Search ordinary odd numbers until one passes the three bases. You still do not win. Explain what kind of number you found.',
        'Compare the two factors of ψ₁₂ and of ψ₁₃ in “Defeat fixed bases”. Search numbers of that form, and count how many your program tries.',
        'Explain why the same number is refused when the bases are picked at random after you have chosen it.',
      ],
      handIn: 'Hand in your program, the exported results and one sentence that answers the last step.',
    },
    defaultTrials: 10,
    maxTrials: 20,
    pythonKit: { href: 'prime-witness-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'prime-witness-challenge.json',
    onMount: (mounted) => {
      // The shared panel gives the box with the printed text the same name as the section around
      // it. A screen reader would list two equal regions, so the box gets a name of its own.
      const printed = mounted.querySelector('#student-output');
      printed?.removeAttribute('aria-labelledby');
      printed?.setAttribute('aria-label', 'Printed text');
    },
  });
}
