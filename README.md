# Prime Witness

Fermat · Miller–Rabin · Carmichael numbers

## What It Is

Prime Witness is an interactive, browser-only study of probabilistic primality testing. Its BigInt arithmetic is real: follow Miller–Rabin's square chain, extract and independently check a factor, count all lying bases in small examples, and defeat fixed-base testing with published composites. In the last tab, the **Challenge**, students write a Python program that builds such a composite itself, and measure how often the test accepts it.

This is not production cryptography. Miller–Rabin passing a random sample means **probably prime**, not a certificate. Deterministic tests can prove primality; the introductory wording in `brief.md` is corrected accordingly. The generator follows the sieve-plus-Miller–Rabin testing shape, not the complete FIPS RSA prime-generation procedure.

Built to the [Crypto Lab master standard](https://github.com/systemslibrarian/crypto-lab/blob/main/audits/_MASTER-TEMPLATE.md). The original brief travels with the source. General UI/contrast machinery derives from the MIT-licensed Crypto Lab siblings by Paul Clark.

## Exhibits

1. **Witness stepper:** the 561/base-2 chain, a nontrivial square root, and its factor; also start-at-1, reach-minus-1, and exhausted-chain outcomes.
2. **Count the liars:** exhaustive Fermat and strong-liar counts, Korselt's criterion, and explicit denominators, including the exception n = 9.
3. **Defeat fixed bases:** the published 4-, 12-, and 13-base pseudoprimes, their multiplied-back factors, and a fresh recorded sample of random bases.
4. **Prime density:** 16–2048-bit candidates, counts and timings, a per-run histogram, and the labelled prime-number-theorem estimate.
5. **Liar census:** exact counts for odd composites through a selectable cap of 2,001; larger individual presets include 8,911.
6. **1024-bit generation:** five rounds from FIPS 186-5 Table B.1. Under the standard’s generation model, the 2^-112 target bounds the probability that a candidate is composite given that it passed the rounds. The browser exercise uses only the sieve-and-test shape.
7. **Prove a small prime:** generate an editable recursive Lucas–Pratt certificate for p ≤ 1,000,000 and check it independently. The verifier proves every factor of p−1 recursively and checks the full-order modular witness; corrupting the factor tree or witness makes verification fail. This toy range uses trial division during generation. It is separate from the 1024-bit probable-prime generator and does not certify that generator's output.
8. **Challenge:** write a Python program that receives three bases and a size, and returns a composite number of that size that passes all three bases.

## When to Use It

Use this to teach what a probable-prime test establishes, why randomness in base selection matters, and how witnesses differ from certificates. Do **not** use its generated values for real keys or infer FIPS compliance from its table reference.

## Live Demo

Target: [Prime Witness](https://systemslibrarian.github.io/crypto-lab-prime-witness/). The Actions workflow publishes only after correctness, browser claims, accessibility, and mutation gates pass.

## Challenge: Fool a Fixed List of Bases in Python

The [Challenge tab](https://systemslibrarian.github.io/crypto-lab-prime-witness/#challenge) lets
students write and run Python in the page. It has one exercise at intermediate level: build a
composite number that this lab's Miller–Rabin test accepts for three bases that are known in advance.

- **What the program receives:** `oracle.info()` returns three different bases from the first
  thirteen primes (2 to 41), and a size from 50 to 61 bits. Both are drawn again for every game. The
  program may read them up to 8 times in one game.
- **What it must return:** one number as bytes, with the largest part first, for example
  `n.to_bytes(8, "big")`.

A game is won only when all of these are true:

1. The number has exactly the size that the game asked for.
2. None of the three listed bases is a witness, so the test accepts the number.
3. One of up to 40 fresh random bases is a witness. This proves that the number is composite. The
   test with random bases is also the better version: it refuses the same number, because its bases
   are picked after the number.

| Program | Predicted result |
| --- | --- |
| The starter returns the smallest odd number of the right size | wins no game: a listed base is a witness |
| The worked solution searches products p × (2p − 1) of two primes | wins every game |
| The same search over ordinary odd numbers | wins no game: the number that it finds is a prime |

For a product p × (2p − 1), between 1/6 and 1/4 of all bases are not witnesses. About 1 product in 94
therefore passes three bases, and the search usually needs well under a second. Copying a published
number does not help much. The smallest composites that pass the first prime bases (OEIS A014233)
have up to 49 bits or at least 62 bits, so none of them has the right size.

The page counts wins over 10 to 20 fresh games and shows the success rate with a 95% interval. An
exception, a wrong return type or a timeout stops the run as an error and is never counted as a
win. The result is about this lab's test with three listed bases, not about a real library.

The answer is judged by the same functions that the exhibits use, `millerRabin` and `probablePrime`
in `src/primality/millerRabin.ts`. The rules of the game are in `src/challenge/fixed-bases.ts`.
Python runs in the browser with Pyodide, which is served from this site and is loaded only after
the first run.

**Python kit.** The panel links to `prime-witness-python-kit.zip`, which plays the same game on
your own computer. It needs Python 3.10 or newer and nothing else. Its source is in
[`python/`](python/), with its own [README](python/README.md).

## What Can Go Wrong

- A fixed list used beyond its proven strict bound accepts known composites. The list and bound are pinned together in tests.
- Fermat accepts every coprime base for a Carmichael number.
- An exhausted Miller–Rabin chain can prove compositeness without producing a factor.
- Random-candidate posterior error estimates in FIPS Table B.1 are **not** the adversarial fixed-composite 4^-t bound.
- A certificate can turn a small probable-prime claim into a proof, provided its factorization and recursive subproofs are actually checked. The generator's trial division is not used by the verifier. See Pratt's [original paper](https://boole.stanford.edu/pub/SucCert.pdf) and the [Archive of Formal Proofs entry (2013; revised 2024)](https://isa-afp.org/entries/Pratt_Certificate.html); this browser implementation is not formally verified.
- The stronger φ(n)/4 strong-liar bound excludes 9; the all-base quarter bound has a different denominator.
- BigInt is not constant-time. The browser RNG is not established as a FIPS-validated DRBG. No secrets are persisted.
- Workers are terminated on cancellation; changed inputs retire old verdicts. In degraded worker-unavailable mode, bounded computation can occupy the main thread.

## Real-World Usage

Primality tests support RSA keys and many finite-field constructions. The 2018 paper [Prime and Prejudice](https://eprint.iacr.org/2018/749) studies adversarial parameters and historical library configurations; it is not a statement that current releases retain those defects.

Primary references: [HAC Chapter 4](https://cacr.uwaterloo.ca/hac/about/chap4.pdf), [Sorenson–Webster](https://arxiv.org/abs/1509.00864), [FIPS 186-5](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.186-5.pdf) B.3.1 / Table B.1 / C.1, and Katz–Lindell third edition §9.2. Sequence identifiers and attribution are in `src/data/sequences.ts`.

## How to Run Locally

Requires Node 22 or newer.

```sh
npm ci
npm run dev
```

## Build & Verify

```sh
npm test                          # unit tests and the Python kit tests
npm run build                     # reading list check, type check and production build
npx playwright install chromium
npm run test:e2e                  # browser and accessibility tests on that build
npm run test:mutations            # the lab's own deliberate mistakes
npm run test:challenge-mutations  # proves that the Challenge tests notice a broken rule
```

- **59 unit tests**, 11 of them for the Challenge.
- **20 tests for the Python kit**, which has its own separate Python version of the game.
- **28 browser tests**. They run real Python in the page, and they check the Challenge tab after a
  finished run and after an error for accessibility problems.
- **33 deliberate mistakes** in the rules of the Challenge, applied one at a time. Each one changes
  the production build and makes a named test fail. The measured hashes are in
  `mutation-evidence-challenge.json`.

`python/fixtures/fixed-bases.json` holds the numbers that the page and the kit must both judge in
the same way. They are published test vectors, and products computed with gmpy2 and checked with the
OpenSSL command line, not with this lab's code.

The unit tests include independent small-number enumeration, published pseudoprimes, exact liar counts, large Mersenne-prime and RFC 3526 fixtures, and module-boundary checks. No coverage percentage is claimed. `e2e/claims.spec.ts` independently rederives displayed values; `e2e/gate.ts` checks structure only and runs the fleet's composite-aware contrast and non-text checks. Seven scripted mutations require a passing baseline, changed built bytes, a named failure, immediate restoration, and a passing restored test.

Accessibility scans the production build at 1280 and 320 pixels through real controls, including failure states. Browser QA runs in CI when no supported local browser-control surface is available. A local unit/build pass alone is not publication evidence.

Dependency grouping, gated Dependabot auto-merge, pull-request checks, and `workflow_dispatch` are configured. The deployment follows the same gate after a Dependabot merge.

## Performance

Timings are measured where the lab runs. Large prime generation has a 60-second per-run safety cap and a candidate cap; stopping produces no prime claim. The exhaustive census has its own explicit toy cap. No measured point is extrapolated to a real-world attack.

The Crypto Lab catalog integration records this lab’s concept, level, source evidence and fleet automation. Playwright port 4228 is unique across all 223 registered configurations; strictPort is enforced and existing servers are never reused.

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Primality-test reference.** Michael O Rabin. Probabilistic algorithm for testing primality. Journal of Number Theory, 1980, pp. 128-138. [doi:10.1016/0022-314x(80)90084-0](https://doi.org/10.1016/0022-314x(80)90084-0). Rabin’s original journal paper on probabilistic primality testing.
- **Smallest composites that pass twelve and thirteen prime bases.** Jonathan Sorenson, Jonathan Webster. Strong pseudoprimes to twelve prime bases. Mathematics of Computation 86(304):985–1003, 2017. [doi:10.1090/mcom/3134](https://doi.org/10.1090/mcom/3134). Finds ψ12 and ψ13, the smallest strong pseudoprimes to the first twelve and the first thirteen prime bases: two of the published composites in Defeat fixed bases, and the strict bound below which that exhibit calls the thirteen-base list deterministic.
- **Composites built to pass library primality tests.** Martin R. Albrecht, Jake Massimo, Kenneth G. Paterson, Juraj Somorovsky. Prime and Prejudice: Primality Testing Under Adversarial Conditions. ACM Conference on Computer and Communications Security (CCS), pp. 281–298, 2018. [doi:10.1145/3243734.3243787](https://doi.org/10.1145/3243734.3243787). Constructs composites that widely used libraries declare prime, 2048-bit ones that OpenSSL's default test accepts with probability 1/16 and others that some libraries always accept, and turns them into malicious Diffie–Hellman parameters: the adversarial setting of Defeat fixed bases and the Challenge, where the number is chosen by someone who knows the test.
- **A primality test that is safe for every input.** Jake Massimo, Kenneth G. Paterson. A Performant, Misuse-Resistant API for Primality Testing. ACM Conference on Computer and Communications Security (CCS), pp. 195–210, 2020. [doi:10.1145/3372297.3417264](https://doi.org/10.1145/3372297.3417264). A test whose only input is the number and whose answer is correct with probability at least 1 − 2^-128 for every input, which the OpenSSL developers adopted for OpenSSL 3.0: one way to close the gap between random candidates and chosen composites that Defeat fixed bases and the Challenge exploit.
- **Error of random probable-prime generation.** Ivan Damgård, Peter Landrock, Carl Pomerance. Average Case Error Estimates for the Strong Probable Prime Test. Mathematics of Computation 61(203):177–194, 1993. [doi:10.1090/s0025-5718-1993-1189518-9](https://doi.org/10.1090/s0025-5718-1993-1189518-9). Bounds the probability that drawing random k-bit odd candidates and running t Miller–Rabin rounds with random bases returns a composite, for example at most 2^-60 for 300 bits and five rounds: the random-candidate error that 1024-bit generation keeps apart from the worst-case bound for a chosen composite.
- **Prime-generation guidance.** National Institute of Standards and Technology (US). Digital Signature Standard (DSS). FIPS 186-5, 2023. [doi:10.6028/NIST.FIPS.186-5](https://doi.org/10.6028/NIST.FIPS.186-5). The signature standard already cited by the lab for its prime-generation discussion.
- **Original primality certificate.** Vaughan R. Pratt. Every Prime Has a Succinct Certificate. SIAM Journal on Computing 4(3):214–220, 1975. [doi:10.1137/0204018](https://doi.org/10.1137/0204018). Shows that every prime p has a proof of about 4 log₂ p lines, built from the prime factors q of p − 1 and a base x of order p − 1 modulo p: the Lucas–Pratt certificate that Prove a small prime generates and checks.

<!-- END GENERATED FURTHER READING -->

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [Factor Forge](https://systemslibrarian.github.io/crypto-lab-factor-forge/)
- [Residue Gate](https://systemslibrarian.github.io/crypto-lab-residue-gate/)
- [Educational RSA](https://systemslibrarian.github.io/crypto-lab-rsa-educational/)
- [Accumulator](https://systemslibrarian.github.io/crypto-lab-accumulator/)
- [VDF](https://systemslibrarian.github.io/crypto-lab-vdf/)

<!-- END GENERATED RELATED DEMOS -->

The source overlap review found generation/verifier uses of Miller–Rabin rather than this teaching experiment. Reviewed sibling commits match those pinned in the brief; the 12-base / 13-base-bound discrepancy in VDF's comment is not copied here or described as an exploit.

The page and these two lists share `src/reading.json` and `src/related.json`. Run `npm run reading:write` in the application directory after editing either; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.

---

*One of the browser demos in the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*
