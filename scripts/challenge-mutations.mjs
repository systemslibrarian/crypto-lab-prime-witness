/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/fixed-bases.ts';
export const testFile = 'src/challenge/fixed-bases.test.ts';

const contract = 'pins the numbers of the game and what info() discloses';
const published = 'judges every answer of the fixture as gmpy2 and OpenSSL do';
const newGame = 'draws new bases and a new size for every game';
const randomBases = 'checks every answer with fresh random bases';
const conditions = 'needs the right size, no listed witness and a random witness, each on its own';
const words = 'names the first thing that went wrong in plain words';
const extremes = 'handles tiny, even and very large numbers without a win or an error';
const errors = 'stops the game on a wrong return type, an argument to info() or too many calls';
const record = 'records the answer and both decisions with the result';

export const mutations = [
  // The win conditions, each removed or loosened on its own.
  { name: 'a number that is too large has the right size', owner: published,
    before: 'const rightSize = size === test.bits;',
    after: 'const rightSize = size >= test.bits;' },
  { name: 'a number that is too small has the right size', owner: conditions,
    before: 'const rightSize = size === test.bits;',
    after: 'const rightSize = size <= test.bits;' },
  { name: 'the last listed base is not tested', owner: conditions,
    before: 'test.bases.find((base) => millerRabin(n, base).composite)',
    after: 'test.bases.slice(0, -1).find((base) => millerRabin(n, base).composite)' },
  { name: 'the decision of the random bases is ignored', owner: conditions,
    before: 'const refusedByRandomBases = random !== null && !random.prime;',
    after: 'const refusedByRandomBases = random !== null;' },
  { name: 'the right size is dropped from the win', owner: conditions,
    before: 'won: rightSize && passesListedBases && refusedByRandomBases,',
    after: 'won: passesListedBases && refusedByRandomBases,' },
  { name: 'the listed bases are dropped from the win', owner: conditions,
    before: 'won: rightSize && passesListedBases && refusedByRandomBases,',
    after: 'won: rightSize && refusedByRandomBases,' },
  { name: 'the random bases are dropped from the win', owner: conditions,
    before: 'won: rightSize && passesListedBases && refusedByRandomBases,',
    after: 'won: rightSize && passesListedBases,' },
  { name: 'numbers below the bases are tested anyway', owner: extremes,
    before: 'const testable = test.bases.every((base) => base < n);',
    after: 'const testable = true;' },

  // The fixed version: how many random bases, and new ones each time.
  { name: 'one random base instead of forty', owner: randomBases,
    before: 'probablePrime(n, RANDOM_ROUNDS)',
    after: 'probablePrime(n, 1)' },
  { name: 'the random bases are always the same', owner: randomBases,
    before: 'probablePrime(n, RANDOM_ROUNDS)',
    after: 'probablePrime(n, RANDOM_ROUNDS, (bytes) => bytes.fill(0))' },
  { name: 'fewer random bases than the page says', owner: contract,
    before: 'export const RANDOM_ROUNDS = 40;',
    after: 'export const RANDOM_ROUNDS = 20;' },

  // What each game hands out.
  { name: 'every game lists the same bases', owner: newGame,
    before: 'left.splice(Number(below(BigInt(left.length))), 1)',
    after: 'left.splice(0, 1)' },
  { name: 'one base can be listed twice', owner: newGame,
    before: 'bases.push(...left.splice(Number(below(BigInt(left.length))), 1));',
    after: 'bases.push(left[Number(below(BigInt(left.length)))]!);' },
  { name: 'the largest base is never listed', owner: newGame,
    before: 'const left: bigint[] = [...THIRTEEN_BASES];',
    after: 'const left: bigint[] = THIRTEEN_BASES.slice(0, -1);' },
  { name: 'every game has the same size', owner: newGame,
    before: 'bits: MIN_BITS + Number(below(BigInt(MAX_BITS - MIN_BITS + 1)))',
    after: 'bits: MIN_BITS' },
  { name: 'the largest size is never drawn', owner: newGame,
    before: 'below(BigInt(MAX_BITS - MIN_BITS + 1))',
    after: 'below(BigInt(MAX_BITS - MIN_BITS))' },
  { name: 'a real game does not draw a new test', owner: newGame,
    before: 'options.test ?? drawTest()',
    after: 'options.test ?? { bases: [2n, 3n, 5n], bits: MIN_BITS }' },
  { name: 'sizes that published numbers have', owner: contract,
    before: 'export const MIN_BITS = 50;',
    after: 'export const MIN_BITS = 49;' },
  { name: 'two listed bases instead of three', owner: contract,
    before: 'export const LISTED_BASES = 3;',
    after: 'export const LISTED_BASES = 2;' },
  { name: 'info() withholds one base', owner: contract,
    before: '{ bases: test.bases.map(Number), bits: test.bits }',
    after: '{ bases: test.bases.slice(1).map(Number), bits: test.bits }' },
  { name: 'info() states a wrong size', owner: contract,
    before: '{ bases: test.bases.map(Number), bits: test.bits }',
    after: '{ bases: test.bases.map(Number), bits: test.bits - 1 }' },
  { name: 'more free calls than the page says', owner: contract,
    before: 'export const INFO_LIMIT = 8;',
    after: 'export const INFO_LIMIT = 9;' },
  { name: 'the call limit is not enforced', owner: errors,
    before: 'publicLimit: INFO_LIMIT,',
    after: 'publicLimit: INFO_LIMIT + 1,' },

  // Wrong answers must be errors, never losses or wins.
  { name: 'text is quietly turned into a number', owner: errors,
    before: 'if (!(raw instanceof Uint8Array)) {',
    after: "if (typeof raw === 'string') return BigInt(raw);\n  if (!(raw instanceof Uint8Array)) {" },
  { name: 'an empty answer is accepted', owner: errors,
    before: 'raw.length < 1 || raw.length > MAX_ANSWER_BYTES',
    after: 'raw.length > MAX_ANSWER_BYTES' },
  { name: 'an answer of any length is accepted', owner: errors,
    before: 'raw.length < 1 || raw.length > MAX_ANSWER_BYTES',
    after: 'raw.length < 1' },
  { name: 'the bytes are read from the wrong end', owner: errors,
    before: 'raw.reduce((value, byte)',
    after: 'raw.reduceRight((value, byte)' },
  { name: 'info() accepts an argument', owner: errors,
    before: 'if (!empty) throw',
    after: 'if (false && !empty) throw' },

  // What the student reads after a game.
  { name: 'the wrong base is named as the witness', owner: words,
    before: 'Base ${result.listedWitness} is a witness',
    after: 'Base ${test.bases[0]} is a witness' },
  { name: 'a listed base is named as the random witness', owner: words,
    before: 'base ${result.randomWitness} is a witness',
    after: 'base ${test.bases[0]} is a witness' },
  { name: 'the reason for a loss names a wrong size', owner: words,
    before: 'Your number has ${result.size} bits.',
    after: 'Your number has ${test.bits} bits.' },
  { name: 'the result does not show the listed witness', owner: record,
    before: 'listed_witness: result.listedWitness === null ? null : String(result.listedWitness),',
    after: 'listed_witness: null,' },
  { name: 'the result does not show the random witness', owner: record,
    before: 'random_witness: result.randomWitness === null ? null : String(result.randomWitness),',
    after: 'random_witness: null,' },
];
