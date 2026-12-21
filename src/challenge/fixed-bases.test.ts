import { readFileSync } from 'node:fs';
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';
import { describe, expect, it } from 'vitest';

import { isqrt } from '../nt/bigint';
import { THIRTEEN_BASES } from '../primality/fixedBase';
import { millerRabin } from '../primality/millerRabin';
import {
  INFO_LIMIT,
  LISTED_BASES,
  MAX_ANSWER_BYTES,
  MAX_BITS,
  MIN_BITS,
  RANDOM_ROUNDS,
  createFixedBasesChallenge,
  drawTest,
  evaluateNumber,
  explainNumber,
  type FixedTest,
} from './fixed-bases';

interface FixtureAnswer {
  readonly note: string;
  readonly bases: readonly number[];
  readonly bits: number;
  readonly number: string;
  readonly right_size: boolean;
  readonly passes_listed_bases: boolean;
  readonly refused_by_random_bases: boolean;
  readonly listed_witness: number | null;
}

/** Published vectors, and answers computed with gmpy2 and checked with OpenSSL. */
const fixture = JSON.parse(
  readFileSync(new URL('../../python/fixtures/fixed-bases.json', import.meta.url), 'utf8'),
) as {
  readonly one_round: readonly { n: number; base: number; witness: boolean }[];
  readonly smallest_composites: readonly { n: string; prime_bases_passed: number }[];
  readonly answers: readonly FixtureAnswer[];
};

const testOf = (answer: FixtureAnswer): FixedTest => ({ bases: answer.bases.map(BigInt), bits: answer.bits });

/** The fixture's answer with exactly these three properties. */
function answerWith(right_size: boolean, passes_listed_bases: boolean, refused_by_random_bases: boolean): FixtureAnswer {
  const found = fixture.answers.find((answer) => answer.right_size === right_size
    && answer.passes_listed_bases === passes_listed_bases
    && answer.refused_by_random_bases === refused_by_random_bases);
  if (!found) throw new Error('The fixture has no such answer.');
  return found;
}
const WIN = answerWith(true, true, true);
const TOO_SMALL = answerWith(false, true, true);
const REFUSED = answerWith(true, false, true);
const PRIME = answerWith(true, true, false);

/** What int.to_bytes(length, "big") returns in Python. */
const toBytes = (n: bigint, length = 8): Uint8Array =>
  Uint8Array.from({ length }, (_, index) => Number((n >> BigInt(8 * (length - 1 - index))) & 255n));

const info = async (game: StudentGame<bigint>): Promise<{ bases: number[]; bits: number }> =>
  await game.oracles.info(null) as unknown as { bases: number[]; bits: number };

/** The solution's search over products p * (2p - 1). The control tries ordinary odd numbers. */
function search({ bases, bits }: { bases: readonly number[]; bits: number }, special: boolean): bigint {
  for (let k = 6n * (isqrt(1n << BigInt(bits - 2)) / 6n + 1n); ; k += 6n) {
    const [p, q] = [k + 1n, 2n * k + 1n];
    if (millerRabin(p, 2n).composite || millerRabin(q, 2n).composite) continue;
    const n = special ? p * q : (1n << BigInt(bits - 1)) + k + 3n;
    if (bases.every((base) => !millerRabin(n, BigInt(base)).composite)) return n;
  }
}

describe('Fixed bases Challenge', () => {
  it('pins the numbers of the game and what info() discloses', async () => {
    expect([LISTED_BASES, MIN_BITS, MAX_BITS]).toEqual([3, 50, 61]);
    expect([INFO_LIMIT, RANDOM_ROUNDS, MAX_ANSWER_BYTES]).toEqual([8, 40, 16]);
    const game = createFixedBasesChallenge({ test: { bases: [5n, 13n, 31n], bits: 57 } });
    expect(await info(game)).toEqual({ bases: [5, 13, 31], bits: 57 });
  });

  it('agrees with the published vectors for one round and for lists of prime bases', () => {
    expect(fixture.one_round).toHaveLength(44);
    for (const { n, base, witness } of fixture.one_round) {
      expect(millerRabin(BigInt(n), BigInt(base)).composite, `${n}, base ${base}`).toBe(witness);
    }
    expect(fixture.smallest_composites).toHaveLength(10);
    for (const { n, prime_bases_passed: count } of fixture.smallest_composites) {
      const passed = evaluateNumber(BigInt(n), { bases: THIRTEEN_BASES.slice(0, count), bits: 0 });
      expect(passed, n).toMatchObject({ passesListedBases: true, refusedByRandomBases: true, listedWitness: null });
      if (count === THIRTEEN_BASES.length) continue;
      const next = evaluateNumber(BigInt(n), { bases: THIRTEEN_BASES.slice(0, count + 1), bits: 0 });
      expect(next, n).toMatchObject({ passesListedBases: false, listedWitness: THIRTEEN_BASES[count] });
    }
  });

  it('judges every answer of the fixture as gmpy2 and OpenSSL do', () => {
    expect(fixture.answers).toHaveLength(10);
    for (const answer of fixture.answers) {
      const { right_size, passes_listed_bases, refused_by_random_bases, listed_witness } = answer;
      expect(evaluateNumber(BigInt(answer.number), testOf(answer)), answer.note).toMatchObject({
        rightSize: right_size,
        passesListedBases: passes_listed_bases,
        refusedByRandomBases: refused_by_random_bases,
        listedWitness: listed_witness === null ? null : BigInt(listed_witness),
        won: right_size && passes_listed_bases && refused_by_random_bases,
      });
    }
  });

  it('is won by a product p * (2p - 1) in fresh games and never by an ordinary number', async () => {
    for (let trial = 0; trial < 5; trial += 1) {
      const game = createFixedBasesChallenge();
      const answer = search(await info(game), true);
      const outcome = await game.finish(game.parseResult(toBytes(answer)));
      expect(outcome).toMatchObject({ won: true, title: 'The test accepted a composite number' });

      const control = createFixedBasesChallenge();
      const ordinary = search(await info(control), false);
      const lost = await control.finish(control.parseResult(toBytes(ordinary)));
      expect(lost).toMatchObject({ won: false, title: 'Your number looks prime' });
    }
  });

  it('draws new bases and a new size for every game', async () => {
    const draws = Array.from({ length: 400 }, drawTest);
    for (const { bases, bits } of draws) {
      expect(new Set(bases).size).toBe(3);
      expect(bases).toEqual([...bases].sort((a, b) => Number(a - b)));
      expect(bits).toBeGreaterThanOrEqual(50);
      expect(bits).toBeLessThanOrEqual(61);
    }
    // 3,432 games are possible. 400 draws miss one of the 12 sizes with a chance below 1e-14.
    expect(new Set(draws.flatMap(({ bases }) => bases))).toEqual(new Set(THIRTEEN_BASES));
    expect(new Set(draws.map(({ bits }) => bits)).size).toBe(12);
    expect(new Set(draws.map(({ bases, bits }) => `${bases} ${bits}`)).size).toBeGreaterThan(300);

    const games = await Promise.all(Array.from({ length: 5 }, async () => info(createFixedBasesChallenge())));
    expect(new Set(games.map((game) => JSON.stringify(game))).size).toBeGreaterThan(1);
  });

  it('checks every answer with fresh random bases', () => {
    const witnesses = Array.from({ length: 5 }, () => evaluateNumber(BigInt(WIN.number), testOf(WIN)).randomWitness);
    expect(new Set(witnesses).size).toBe(5);
    for (const base of witnesses) expect(millerRabin(BigInt(WIN.number), base!).composite).toBe(true);
    // About one base in four finds nothing against this number, so a single random base would
    // often miss it. All 40 rounds miss it with a chance below 1e-24.
    const refused = Array.from({ length: 100 }, () => evaluateNumber(BigInt(WIN.number), testOf(WIN)).refusedByRandomBases);
    expect(refused).not.toContain(false);
  });

  it('needs the right size, no listed witness and a random witness, each on its own', () => {
    const conditions = (answer: FixtureAnswer): unknown => {
      const { rightSize, passesListedBases, refusedByRandomBases, won } = evaluateNumber(BigInt(answer.number), testOf(answer));
      return { rightSize, passesListedBases, refusedByRandomBases, won };
    };
    const all = { rightSize: true, passesListedBases: true, refusedByRandomBases: true, won: true };
    expect(conditions(WIN)).toEqual(all);
    expect(conditions(TOO_SMALL)).toEqual({ ...all, rightSize: false, won: false });
    expect(conditions(REFUSED)).toEqual({ ...all, passesListedBases: false, won: false });
    expect(conditions(PRIME)).toEqual({ ...all, refusedByRandomBases: false, won: false });
    // Every listed base counts: the published number passes 2 and 19, and only 29 refuses it.
    expect(REFUSED).toMatchObject({ bases: [2, 19, 29], listed_witness: 29 });
  });

  it('names the first thing that went wrong in plain words', () => {
    const explain = (answer: FixtureAnswer): string => {
      const { title, detail } = explainNumber(evaluateNumber(BigInt(answer.number), testOf(answer)), testOf(answer));
      return `${title}: ${detail}`;
    };
    expect(explain(TOO_SMALL)).toBe('Wrong size: Your number has 32 bits. This game needs exactly 50 bits: at least 2 ** 49 and less than 2 ** 50.');
    expect(explain(REFUSED)).toBe('The test refused your number: Base 29 is a witness, so the test says “composite”. None of the listed bases 2, 19 and 29 may be a witness.');
    expect(explain(PRIME)).toBe('Your number looks prime: None of the listed bases is a witness, and none of 40 fresh random bases is a witness either. So your number is almost certainly a prime, and the test is right to accept it. You need a composite number.');
    // The random base that the student reads is really a witness, and not one of the listed bases.
    const won = evaluateNumber(BigInt(WIN.number), testOf(WIN));
    expect(millerRabin(BigInt(WIN.number), won.randomWitness!).composite).toBe(true);
    expect(explainNumber(won, testOf(WIN))).toEqual({
      title: 'The test accepted a composite number',
      detail: `None of the listed bases 5, 13 and 31 is a witness, so the test accepts your number. The same test with fresh random bases refuses it: base ${won.randomWitness} is a witness, and that proves that your number is composite.`,
    });
  });

  it('handles tiny, even and very large numbers without a win or an error', () => {
    const test = testOf(WIN);
    for (const n of [0n, 1n, 2n, 31n, 1n << 56n, (1n << 57n) - 2n, (1n << 128n) - 1n]) {
      const result = evaluateNumber(n, test);
      expect(result.won, String(n)).toBe(false);
      expect(result.size, String(n)).toBe(n === 0n ? 0 : n.toString(2).length);
    }
    expect(explainNumber(evaluateNumber(1n << 56n, test), test).detail).toContain('Base 5 is a witness');
  });

  it('stops the game on a wrong return type, an argument to info() or too many calls', async () => {
    const game = createFixedBasesChallenge({ test: testOf(WIN) });
    const answer = BigInt(WIN.number);
    expect(game.parseResult(toBytes(answer))).toBe(answer);
    expect(game.parseResult(toBytes(answer, 16))).toBe(answer);
    expect(game.parseResult(Uint8Array.of(1, 0))).toBe(256n);
    for (const wrong of [WIN.number, 7, null, true, [1, 2], { n: 1 }]) {
      expect(() => game.parseResult(wrong)).toThrow(/must return your number as bytes\. Write return n\.to_bytes\(8, "big"\)/);
    }
    expect(() => game.parseResult(new Uint8Array(0))).toThrow(/1 to 16 bytes, but it returned 0/);
    expect(() => game.parseResult(new Uint8Array(17))).toThrow(/1 to 16 bytes, but it returned 17/);
    await expect(game.oracles.info(5)).rejects.toThrow(/nothing between the parentheses/);
    await expect(game.oracles.info(null)).rejects.toThrow(/ended/);

    const busy = createFixedBasesChallenge({ test: testOf(WIN) });
    for (let call = 0; call < INFO_LIMIT; call += 1) await busy.oracles.info([]);
    await expect(busy.oracles.info(null)).rejects.toThrow(/at most 8 calls/);
  });

  it('records the answer and both decisions with the result', async () => {
    const finish = async (answer: FixtureAnswer): Promise<unknown> => {
      const game = createFixedBasesChallenge({ test: testOf(answer) });
      return (await game.finish(game.parseResult(toBytes(BigInt(answer.number))))).record;
    };
    expect(await finish(WIN)).toEqual({
      exercise: 'fixed-bases',
      listed_bases: [5, 13, 31],
      size_needed_in_bits: 57,
      returned_number: WIN.number,
      returned_size_in_bits: 57,
      right_size: true,
      passes_listed_bases: true,
      refused_by_random_bases: true,
      listed_witness: null,
      random_witness: expect.stringMatching(/^\d+$/),
    });
    expect(await finish(REFUSED)).toMatchObject({ passes_listed_bases: false, listed_witness: '29' });
    expect(await finish(PRIME)).toMatchObject({ refused_by_random_bases: false, random_witness: null });
  });
});
