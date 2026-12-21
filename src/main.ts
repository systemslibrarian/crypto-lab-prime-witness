import './style.css';
import {mountPrimeWitnessChallenge} from './student-challenge';
import {certificatePanel} from './ui/certificate';
import {el,field,select,table,metrics,verdict,mount,retirement,decimal,integer,setError,histogram} from './ui/ui';
import {Runner} from './ui/runner';import {run} from './worker/tasks';import {millerRabin,type Trace} from './primality/millerRabin';import {countLiars} from './primality/liars';import {korselt} from './primality/korselt';import {fixedBaseExhibit,STRICT_BOUND} from './primality/fixedBase';import {fixedFixtures} from './data/sequences';import {checkedFactor,trialPrime} from './truth/sieve';import {density,FIPS_PROFILE,generate} from './gen/fips186';
const createWorker=()=>new Worker(new URL('./worker/compute.worker.ts',import.meta.url),{type:'module'});
const sources='<details><summary>Sources and exact scope</summary><ul><li>Katz &amp; Lindell, <em>Introduction to Modern Cryptography</em>, third edition, §9.2. The half-bound proof and perfect-power check are distinct from the stronger Rabin–Monier bound.</li><li><a href="https://cacr.uwaterloo.ca/hac/about/chap4.pdf">Handbook of Applied Cryptography §4.2</a>, Algorithm 4.24 and Fact 4.23.</li><li><a href="https://arxiv.org/abs/1509.00864">Sorenson &amp; Webster: Strong pseudoprimes to twelve prime bases</a>, Math. Comp. 86 (2017), Theorem 1.1.</li><li><a href="https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.186-5.pdf">FIPS 186-5</a>: B.3.1, Table B.1, and Appendix C.1.</li><li><a href="https://eprint.iacr.org/2018/749">Prime and Prejudice (CCS 2018)</a> studied adversarial parameters, including historical OpenSSL configurations accepting constructed 2048-bit composites with probability 1/16. This is a historical result, not a claim about current releases.</li></ul><p>AKS and large-input proof systems such as ECPP are not implemented. The separate toy-range exhibit generates and independently checks recursive Lucas–Pratt certificates for p ≤ 1,000,000; it does not certify the 1024-bit probable-prime generator above. Lucas / Baillie–PSW and safe-prime generation are future extensions.</p></details>';
function startTask(panel:HTMLElement,out:HTMLElement){const notice=el('.notice',panel);const runner=new Runner(createWorker,run,notice);retirement(panel,out,()=>runner.cancel());el('.cancel',panel).onclick=()=>{runner.cancel();out.innerHTML=verdict('warn','Cancelled','No result from this run is retained.');};return runner;}
function chainPanel(panel:HTMLElement):void{
 panel.innerHTML='<div class="eyebrow">THE HEADLINE MECHANISM</div><h2>Find a reason this number is not prime</h2><p>Miller–Rabin follows a chain of squares. Certain patterns cannot occur modulo a prime. Finding one is conclusive; failing to find one is not always a proof.</p><div class="row">'+field('n','Candidate n','561')+field('base','Base a','2')+'<button class="primary" id="inspect">Inspect chain</button></div><div class="row"><button id="preset-carmichael">561, base 2</button><button id="preset-exhausted">15, base 2</button><button id="preset-prime">17, base 3</button></div><div id="chain-out" class="result" role="status" aria-live="polite"></div>'+sources;
 const out = el('#chain-out');
 let trace: Trace | null = null;
 let index = 0;
 const draw = () => {
  if (!trace) return;
  const t = trace;
  const focused = out.contains(document.activeElement) ? document.activeElement?.id : undefined;
  const done = index >= t.chain.length - 1;
  let content = metrics([['Candidate n', t.n]]);
  if (t.chain.length) {
   content = metrics([['Candidate n', t.n], ['s', t.s], ['Odd d', t.d]])
    + `<p class="mono">n − 1 = 2^${t.s} × ${t.d}</p>`
    + `<div class="trace" data-chain="${t.chain.join(',')}">`
    + t.chain.slice(0, index + 1).map((value, step) =>
     `<div class="step ${step === index ? 'current' : ''}"><small>${step === 0 ? 'a^d' : 'square previous'}</small>`
     + `<strong data-chain-value>${value}</strong><small>mod ${t.n}${value === t.n - 1n ? ' = −1' : ''}</small></div>`
    ).join('')
    + `</div><div class="row"><button id="back" ${index === 0 ? 'disabled' : ''}>Previous square</button>`
    + `<button id="next" ${done ? 'disabled' : ''}>Next square</button>`
    + `<span>Step ${index + 1} of ${t.chain.length}</span></div>`;
  } else {
   content += '<p>No modular squaring was needed for this result.</p>';
  }
  if (done) {
   const isSmallPrime = t.n <= 10000000n && trialPrime(t.n);
   const label = t.n < 2n ? 'NEITHER PRIME NOR COMPOSITE'
    : t.composite ? (t.n % 2n === 0n ? 'COMPOSITE — even number' : 'COMPOSITE — witness a = ' + t.a)
    : isSmallPrime ? 'PROVEN PRIME — independent trial division' : 'NO WITNESS — this base passed';
   const tone = t.n < 2n ? 'warn' : t.composite ? 'alarm' : isSmallPrime ? 'pass' : 'warn';
   content += verdict(tone, label, t.reason, 'chain');
   const factor = t.factor;
   if (factor !== null && checkedFactor(t.n, factor)) {
    content += `<p data-factor="${factor}" data-n="${t.n}">Factor checked: <code>${factor} × ${t.n / factor} = ${t.n}</code>.</p>`;
   }
   content += '<p class="note">A factor is shown only after an independent multiply-back. A composite witness need not provide a factor. “Liar” applies only when the number is independently known to be composite.</p>';
  }
  out.innerHTML = content;
  if (t.chain.length) {
   const next = el<HTMLButtonElement>('#next', out);
   const back = el<HTMLButtonElement>('#back', out);
   next.onclick = () => { index++; draw(); };
   back.onclick = () => { index--; draw(); };
   if (focused === 'next') (next.disabled ? back : next).focus();
   if (focused === 'back') (back.disabled ? next : back).focus();
  }
 };
 const rememberInputs = retirement(panel, out, () => { trace = null; });
 function inspect() {
  rememberInputs();
  trace = null;
  try {
   trace = millerRabin(decimal('#n'), decimal('#base'));
   index = 0;
   draw();
  } catch (error) {
   setError(out, error);
  }
 }
 el('#inspect').onclick = inspect;
 const presets = [
  ['preset-carmichael', '561', '2'],
  ['preset-exhausted', '15', '2'],
  ['preset-prime', '17', '3'],
 ];
 for (const [id, n, base] of presets) {
  el('#' + id).onclick = () => {
   el<HTMLInputElement>('#n').value = n;
   el<HTMLInputElement>('#base').value = base;
   inspect();
  };
 }
 inspect();
}
function liarsPanel(panel:HTMLElement):void{
 panel.innerHTML='<div class="eyebrow">FERMAT vs MILLER–RABIN</div><h2>Count every base that lies</h2><p>A composite can look prime to a test. A Carmichael number fools Fermat for every base coprime to it; Miller–Rabin catches many of those same bases.</p><div class="row">'+select('liar-n','Composite preset',[['561','561 — Carmichael'],['341','341 — Fermat pseudoprime'],['703','703 — quarter of the units'],['8911','8911 — both lessons'],['9','9 — named exception'],['25','25 — prime power']])+'<button class="primary" id="count">Count all bases</button><button class="cancel">Cancel</button></div><p class="notice note" role="status"></p><div id="liar-out" class="result" role="status" aria-live="polite"></div><details><summary>The two bounds and their denominators</summary><p>Over bases 1 through n−1, at most one quarter are strong liars for any odd composite. The stronger unit-group bound is φ(n)/4 for odd composites except n = 9; 9 has two strong liars among six units. Katz–Lindell’s half-bound proof excludes prime powers and Algorithm 9.44 checks them first. The stronger Rabin–Monier result includes those powers.</p><p>Sampling random bases from 2 through n−2 excludes two trivial liars. Do not confuse that sampled fraction with the unit-group fractions below.</p></details>'+sources;
 const out=el('#liar-out'),runner=startTask(panel,out);
 el('#count').onclick=async()=>{out.textContent='Counting each base exactly…';try{const n=decimal('#liar-n'),c=await runner.run<ReturnType<typeof countLiars>>('count',{n:String(n)});const k=korselt(n);out.innerHTML=metrics([['φ(n): coprime bases',c.phi],['Fermat liars',c.fermatLiars],['Strong liars',c.strong],['Strong liars / φ(n)',(100*c.strong/c.phi).toFixed(3)+'%']])+'<div data-count-n="'+n+'" data-phi="'+c.phi+'" data-fermat="'+c.fermatLiars+'" data-strong="'+c.strong+'"></div>';
 if(c.fermatLiars===c.phi&&c.composite)out.innerHTML+=verdict('alarm','EVERY COPRIME BASE PASSES — AND COMPOSITE','Passing Fermat’s test for every coprime base does not show a number is prime.','fermat-negative');
 out.innerHTML+='<p>'+c.strong+' of '+(n-1n)+' total bases are strong liars. '+(n===9n?'The φ(n)/4 bound specifically excludes 9.':'The strong-liar count is compared with φ(n)/4 = '+c.phi/4+'.')+'</p><h3>Korselt’s criterion, computed</h3>'+table(['Prime factor','Exponent','p − 1 divides n − 1'],k.factors.map(([p,e])=>[p,e,(n-1n)%(p-1n)===0n?'Yes':'No']))+'<p>Squarefree: '+(k.squarefree?'yes':'no')+'. Carmichael: '+(k.carmichael?'yes':'no')+'. Non-coprime bases reveal a gcd factor: '+((Number(n-1n)-c.phi)/Number(n-1n)*100).toFixed(2)+'% of bases 1…n−1.</p>';
 if(c.rows.length)out.innerHTML+='<details><summary>Inspect all '+c.rows.length+' base results</summary>'+table(['Base','Coprime','Fermat','Miller–Rabin'],c.rows.map(r=>[r.base,r.unit?'yes':'no',r.fermat?'liar':'witness',r.strong?'liar':'witness']))+'</details>';
 }catch(e){if(String(e).includes('Cancelled'))return;setError(out,e);}};
}
function fixedPanel(panel:HTMLElement):void{
 panel.innerHTML='<div class="eyebrow">THE ADVERSARY CHOOSES n</div><h2>A fixed list is only as good as its proven range</h2><p>These published composites pass successive lists of prime bases. Multiply their factors back, watch the fixed tests accept, then try fresh random bases on the same number.</p><div class="row">'+select('fixture','Published strong pseudoprime',[['1','ψ₁₂ — passes first twelve bases'],['0','ψ₄ — passes first four bases'],['2','ψ₁₃ — passes first thirteen bases']])+'<button id="fixed" class="primary">Run fixed list</button><button id="random">Try 100 random bases</button><button class="cancel">Cancel</button></div><p class="notice note" role="status"></p><div id="fixed-out" class="result" role="status" aria-live="polite"></div><div id="random-out" role="status" aria-live="polite"></div><p class="callout">Below '+STRICT_BOUND+', the first thirteen prime bases are a proven deterministic set. The bound is strict: at the bound itself, a composite passes. The fixed list and its bound belong together.</p>'+sources;
 const out=el('#fixed-out'),randomOut=el('#random-out'),runner=startTask(panel,out);retirement(panel,randomOut);
 const fixed=()=>{const fixture=fixedFixtures[Number(el<HTMLSelectElement>('#fixture').value)];const rows=fixedBaseExhibit(fixture.n,fixture.k);if(fixture.p*fixture.q!==fixture.n)throw Error('Fixture factor check failed');out.innerHTML='<p>n = <code data-fixed-n>'+fixture.n+'</code></p>'+table(['Base','Result'],rows.map(r=>[r.a,r.passes?'No witness':'COMPOSITE witness']))+verdict('alarm','PASSED ALL '+fixture.k+' FIXED BASES — AND COMPOSITE','Passing Miller–Rabin with a fixed list of bases does not show a number is prime outside that list’s proven range.','fixed-negative')+'<p data-fixed-product="'+fixture.n+'">'+fixture.p+' × '+fixture.q+' = '+fixture.n+'</p><p>The next prime base, '+fixture.next+', '+(millerRabin(fixture.n,fixture.next).composite?'rejects it.':'also passes.')+'</p>';};
 el('#fixed').onclick=fixed;el('#random').onclick=async()=>{fixed();randomOut.textContent='Sampling fresh unbiased bases…';try{const f=fixedFixtures[Number(el<HTMLSelectElement>('#fixture').value)];const rows=await runner.run<{a:bigint;rejects:boolean}[]>('random',{n:String(f.n),count:100});const rejected=rows.filter(x=>x.rejects).length;randomOut.innerHTML=metrics([['Measured rejections',rejected+' / '+rows.length],['Sample rate',rejected+'%'],['Worst-case guarantee','≥ 75% per round']])+'<p>This is a sample, not an exact liar count. Bases were generated by crypto.getRandomValues with rejection sampling. The actual bases are recorded below so this sample can be replayed.</p><details><summary>Sampled bases</summary>'+table(['Base','Result'],rows.map(x=>[x.a,x.rejects?'witness':'no witness']))+'</details>';}catch(e){if(!String(e).includes('Cancelled'))setError(randomOut,e);}};fixed();
}
function generationPanel(panel:HTMLElement,fips=false):void{
 panel.innerHTML='<div class="eyebrow">'+(fips?'FIPS 186-5 TESTING SHAPE':'PRIME DENSITY')+'</div><h2>'+(fips?'Make a 1024-bit probable prime':'How many candidates until a prime?')+'</h2><p>Draw an odd candidate with its top bit set, sieve out small factors, and look for Miller–Rabin witnesses. Each failed candidate is counted. All durations are measured in this browser.</p>'+(fips?'<p class="callout">FIPS 186-5 Table B.1 gives five Miller–Rabin rounds for a 1024-bit p/q candidate at the 2⁻¹¹² random-generation target; Appendix C.1 derives the count. Under the standard’s random-generation model, 2⁻¹¹² bounds the probability that a candidate is composite given that it passes those rounds. The separate fixed-composite bound concerns the probability of passing given a composite.</p>':'')+'<div class="row">'+select('bits','Candidate size',fips?[['1024','1024 bits']]:[['16','16 bits'],['32','32 bits'],['64','64 bits'],['128','128 bits'],['512','512 bits'],['1024','1024 bits'],['2048','2048 bits']])+select('runs','Independent runs',fips?[['1','1 run'],['3','3 runs']]:[['10','10 runs'],['1','1 run'],['30','30 runs']])+'<button class="primary" id="generate">Generate and measure</button><button class="cancel">Cancel</button></div><p class="notice note" role="status"></p><div id="gen-out" class="result" role="status" aria-live="polite"></div>'+(fips?'<p class="note">Not a FIPS-conformant RSA key generator: this uses a browser RNG, not a validated DRBG, and omits RSA exponent constraints, the standard’s candidate interval, and the p−q distance checks in A.1.3. B.3.1 is the Miller–Rabin test itself. A probable prime is not a primality certificate.</p>':'<p class="note">The prime-number theorem predicts about (bits × ln 2) / 2 odd candidates per prime. Katz–Lindell’s lower bound 1/(3n) is for n-bit integers, not just odd candidates. Small sizes are independently proved by trial division; larger candidates are labelled probable.</p>')+sources;
 const out=el('#gen-out'),runner=startTask(panel,out);el('#generate').onclick=async()=>{try{const bits=integer('#bits',16,2048),count=integer('#runs',1,30),rounds=fips?FIPS_PROFILE.rounds:40;out.textContent='Drawing candidates…';const rows=await runner.run<ReturnType<typeof generate>[]>('generate',{bits,count,rounds},data=>{const p=data as {run:number;tries:number};out.textContent='Run '+p.run+': '+p.tries+' candidates tested…';});const mean=rows.reduce((s,r)=>s+r.tries,0)/rows.length;out.innerHTML=metrics([['Measured mean tries',mean.toFixed(2)],['PNT estimate',density(bits).toFixed(2)],['Runs',rows.length],['Rounds per accepted candidate',rounds]])+histogram(rows.map(r=>r.tries),'Measured candidate counts by run; exact values follow in the table')+table(['Run','Tries','Sieved','MR rounds executed','Milliseconds'],rows.map((r,i)=>[i+1,r.tries,r.sieved,r.roundsRun,r.ms.toFixed(1)]),'Prime generation results')+'<div data-mean="'+mean+'" data-tries="'+rows.map(r=>r.tries).join(',')+'"></div>';
 rows.forEach((row, index) => {
  const exact = bits <= 20 ? trialPrime(row.n) : null;
  const label = exact === null ? 'PROBABLY PRIME — no witness in ' + rounds + ' random bases'
   : exact ? 'PROVEN PRIME — independent trial division' : 'COMPOSITE — independent trial division';
  const tone = exact === null ? 'warn' : exact ? 'pass' : 'alarm';
  const note = exact === false ? ' (the exact test overrides the probable-prime result)' : '';
  out.innerHTML += verdict(tone, label, 'Run ' + (index + 1) + ': ' + row.n + note, 'generation')
   + '<details><summary>Candidate’s recorded bases</summary><p class="mono">' + row.bases.join(', ') + '</p></details>';
 });}catch(e){if(!String(e).includes('Cancelled'))setError(out,e);}};
}
function searchPanel(panel:HTMLElement):void{
 panel.innerHTML='<div class="eyebrow">EXACT, TOY-SCALE CENSUS</div><h2>Where do the worst liar fractions occur?</h2><p>For every odd composite under the cap, try every base and count strong liars. The denominator here is φ(n), the coprime bases; n = 9 is the named exception to the quarter bound.</p><div class="row">'+select('search-cap','Search up to',[['101','101'],['1001','1,001'],['2001','2,001']])+'<button id="search" class="primary">Enumerate composites</button><button class="cancel">Cancel</button></div><p class="notice note" role="status"></p><div id="search-out" class="result" role="status" aria-live="polite"></div>'+sources;
 const out=el('#search-out'),runner=startTask(panel,out);el('#search').onclick=async()=>{out.textContent='Enumerating composites and bases…';try{const rows=await runner.run<{n:number;phi:number;strong:number;fraction:number}[]>('search',{max:integer('#search-cap',9,2001)});out.innerHTML='<svg class="chart" viewBox="0 0 620 260" role="img" aria-label="Exact strong-liar fractions among units, one point per composite"><title>Exact fractions, tabulated below</title><line x1="35" y1="75" x2="600" y2="75" stroke-dasharray="5 5"/><text x="38" y="65">φ(n)/4 bound, except n=9</text>'+rows.map(r=>'<circle cx="'+(35+565*r.n/rows.at(-1)!.n)+'" cy="'+(225-r.fraction*600)+'" r="2.5"/>').join('')+'<text x="35" y="250">n = 9 → '+rows.at(-1)!.n+'</text></svg>'+metrics([['Composites exhaustively counted',rows.length],['Quarter cases (excluding 9)',rows.filter(r=>r.n!==9&&4*r.strong===r.phi).map(r=>r.n).join(', ')||'none']])+table(['n','φ(n)','Strong liars','Fraction of units'],rows.map(r=>[r.n,r.phi,r.strong,(100*r.fraction).toFixed(3)+'%']));}catch(e){if(!String(e).includes('Cancelled'))setError(out,e);}};
}
mount('Prime Witness','Fermat · Miller–Rabin · Carmichael numbers','Watch a composite betray itself, count the bases that hide it, and generate probable primes from fresh random candidates.','Cryptographic keys depend on prime numbers. A test that reports “no witness” can still be wrong—and the way you choose its bases determines what that result means.',[
 {id:'chain',label:'Witness stepper',render:chainPanel},{id:'liars',label:'Count the liars',render:liarsPanel},{id:'fixed',label:'Defeat fixed bases',render:fixedPanel},{id:'density',label:'Prime density',render:p=>generationPanel(p)},{id:'search',label:'Liar census',render:searchPanel},{id:'fips',label:'1024-bit generation',render:p=>generationPanel(p,true)},{id:'certificate',label:'Prove a small prime',render:certificatePanel}
],[['Factor Forge','factor-forge'],['Residue Gate','residue-gate'],['Educational RSA','rsa-educational'],['Accumulator','accumulator'],['VDF','vdf']],mountPrimeWitnessChallenge);
