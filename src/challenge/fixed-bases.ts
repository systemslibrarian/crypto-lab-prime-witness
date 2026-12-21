/**
 * Challenge game: build a composite number that this lab's Miller-Rabin test accepts for
 * three announced bases.
 *
 * Every game draws three bases from the lab's list of thirteen and a size in bits. The
 * student sees both before choosing a number. That order is the mistake this exercise is
 * about. The answer is judged by the lab's own functions: millerRabin for the listed bases,
 * and probablePrime with fresh random bases as the fixed version. Nothing here
 * re-implements them.
 */

import {
  createBudgetedGame,
  type KitJudgement,
  type StudentGame,
  type WireValue,
} from 'crypto-lab-hidden-bit/experiments';

import { below } from '../nt/bigint';
import { THIRTEEN_BASES } from '../primality/fixedBase';
import { millerRabin, probablePrime } from '../primality/millerRabin';

/** `oracle.info()` is free and always returns the same values within one game. */
export const INFO_LIMIT = 8;
/** How many bases the test announces in each game. */
export const LISTED_BASES = 3;
/**
 * The size of the number in bits. The published list of smallest composites that pass the
 * first prime bases (OEIS A014233) has numbers of 11 to 49 bits and of 62 bits or more, so
 * no number from that list has the right size.
 */
export const MIN_BITS = 50;
export const MAX_BITS = 61;
/** Rounds of the fixed version, as in the lab's prime density exhibit. */
export const RANDOM_ROUNDS = 40;
/** The longest answer, in bytes. */
export const MAX_ANSWER_BYTES = 16;

/** What one game announces before the student chooses a number. */
export interface FixedTest {
  readonly bases: readonly bigint[];
  readonly bits: number;
}

export interface NumberEvaluation {
  readonly size: number;
  /** The number has exactly the announced size. */
  readonly rightSize: boolean;
  /** The test finds no witness among the listed bases, so it accepts the number. */
  readonly passesListedBases: boolean;
  /** The fixed version, with fresh random bases, refuses the number. */
  readonly refusedByRandomBases: boolean;
  readonly won: boolean;
  /** The first listed base that gives the answer "composite", if there is one. */
  readonly listedWitness: bigint | null;
  /** The random base that gives the answer "composite", if there is one. */
  readonly randomWitness: bigint | null;
}

const sizeInBits = (n: bigint): number => (n === 0n ? 0 : n.toString(2).length);

/** Three different bases and a size, drawn with the lab's unbiased random numbers. */
export function drawTest(): FixedTest {
  const left: bigint[] = [...THIRTEEN_BASES];
  const bases: bigint[] = [];
  while (bases.length < LISTED_BASES) {
    bases.push(...left.splice(Number(below(BigInt(left.length))), 1));
  }
  bases.sort((a, b) => Number(a - b));
  return { bases, bits: MIN_BITS + Number(below(BigInt(MAX_BITS - MIN_BITS + 1))) };
}

/** Ask both versions of the lab's test about one number and state each win condition separately. */
export function evaluateNumber(n: bigint, test: FixedTest): NumberEvaluation {
  const size = sizeInBits(n);
  const rightSize = size === test.bits;
  // The lab's test needs every base to be smaller than the number.
  const testable = test.bases.every((base) => base < n);

  const listedWitness = testable
    ? test.bases.find((base) => millerRabin(n, base).composite) ?? null
    : null;
  const passesListedBases = testable && listedWitness === null;

  const random = testable ? probablePrime(n, RANDOM_ROUNDS) : null;
  const refusedByRandomBases = random !== null && !random.prime;
  return {
    size,
    rightSize,
    passesListedBases,
    refusedByRandomBases,
    won: rightSize && passesListedBases && refusedByRandomBases,
    listedWitness,
    randomWitness: random?.witness ?? null,
  };
}

const baseList = (bases: readonly bigint[]): string =>
  `${bases.slice(0, -1).join(', ')} and ${bases.at(-1)}`;

/** Say what happened in plain words, naming the first condition that failed. */
export function explainNumber(
  result: NumberEvaluation,
  test: FixedTest,
): { readonly title: string; readonly detail: string } {
  if (!result.rightSize) {
    return {
      title: 'Wrong size',
      detail: `Your number has ${result.size} bits. This game needs exactly ${test.bits} bits: at least 2 ** ${test.bits - 1} and less than 2 ** ${test.bits}.`,
    };
  }
  if (!result.passesListedBases) {
    return {
      title: 'The test refused your number',
      detail: `Base ${result.listedWitness} is a witness, so the test says “composite”. None of the listed bases ${baseList(test.bases)} may be a witness.`,
    };
  }
  if (!result.refusedByRandomBases) {
    return {
      title: 'Your number looks prime',
      detail: `None of the listed bases is a witness, and none of ${RANDOM_ROUNDS} fresh random bases is a witness either. So your number is almost certainly a prime, and the test is right to accept it. You need a composite number.`,
    };
  }
  return {
    title: 'The test accepted a composite number',
    detail: `None of the listed bases ${baseList(test.bases)} is a witness, so the test accepts your number. The same test with fresh random bases refuses it: base ${result.randomWitness} is a witness, and that proves that your number is composite.`,
  };
}

function readNumber(raw: unknown): bigint {
  if (!(raw instanceof Uint8Array)) {
    throw new Error('build_input(oracle) must return your number as bytes. Write return n.to_bytes(8, "big") to turn the number n into bytes.');
  }
  if (raw.length < 1 || raw.length > MAX_ANSWER_BYTES) {
    throw new Error(`build_input(oracle) must return 1 to ${MAX_ANSWER_BYTES} bytes, but it returned ${raw.length}.`);
  }
  return raw.reduce((value, byte) => value * 256n + BigInt(byte), 0n);
}

export interface FixedBasesOptions {
  /** Fixed bases and size for tests. Real games always draw new ones. */
  readonly test?: FixedTest;
}

/** One fresh game for the browser Challenge. */
export function createFixedBasesChallenge(options: FixedBasesOptions = {}): StudentGame<bigint> {
  const test = options.test ?? drawTest();
  const info: WireValue = { bases: test.bases.map(Number), bits: test.bits };

  return createBudgetedGame<bigint>({
    budget: 0,
    publicLimit: INFO_LIMIT,
    methods: {
      info: {
        counted: false,
        run(argument: unknown): WireValue {
          const empty = argument === null || argument === undefined || (Array.isArray(argument) && argument.length === 0);
          if (!empty) throw new Error('Call oracle.info() with nothing between the parentheses.');
          return info;
        },
      },
    },
    parseResult: readNumber,
    judge(answer: bigint): KitJudgement {
      const result = evaluateNumber(answer, test);
      return {
        won: result.won,
        ...explainNumber(result, test),
        record: {
          exercise: 'fixed-bases',
          listed_bases: test.bases.map(Number),
          size_needed_in_bits: test.bits,
          returned_number: String(answer),
          returned_size_in_bits: result.size,
          right_size: result.rightSize,
          passes_listed_bases: result.passesListedBases,
          refused_by_random_bases: result.refusedByRandomBases,
          listed_witness: result.listedWitness === null ? null : String(result.listedWitness),
          random_witness: result.randomWitness === null ? null : String(result.randomWitness),
        },
      };
    },
  });
}
