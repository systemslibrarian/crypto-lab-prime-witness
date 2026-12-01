import {test,expect} from '@playwright/test';import {boot} from './gate';
const gcd=(a:bigint,b:bigint):bigint=>b?gcd(b,a%b):a;
test('the proof verdict follows the current certificate text', async ({ page }) => {
  await boot(page);
  await page.getByRole('tab', {name: /Prove a small prime/}).click();
  const editor = page.locator('#certificate-json');
  const verdict = page.locator('[data-verdict=certificate]');
  const generate = page.getByRole('button', {name: 'Generate proof'});
  const proof97 = await editor.inputValue();
  await editor.fill('');
  await expect(verdict).toHaveCount(0);
  await generate.click();
  await editor.dispatchEvent('input');
  await expect(verdict).toContainText('recursive certificate checks pass');
  await page.locator('#certificate-p').fill('2');
  await generate.click();
  await expect(verdict).toContainText('base case for 2');
  await editor.fill(proof97);
  await expect(verdict).toHaveCount(0);
  await page.getByRole('button', {name: 'Verify pasted proof'}).click();
  await expect(verdict).toContainText('recursive certificate checks pass');
  await expect(page.locator('#certificate-out')).toContainText('Top candidate: 97');
});
test('editable certificate is independently checked and tampering retires proof',async({page})=>{
  await boot(page);
  await page.getByRole('tab',{name:/Prove a small prime/}).click();
  await expect(page.locator('[data-verdict=certificate]')).toContainText('PROVEN PRIME');
  const proof=JSON.parse(await page.locator('#certificate-json').inputValue());
  expect(proof.p).toBe('97');
  expect(proof.factors.reduce((product:bigint,f:{q:string;exponent:number})=>product*BigInt(f.q)**BigInt(f.exponent),1n)).toBe(96n);
  proof.witness='1';
  await page.locator('#certificate-json').fill(JSON.stringify(proof));
  await expect(page.locator('[data-verdict=certificate]')).toHaveCount(0);
  await page.getByRole('button',{name:'Verify pasted proof'}).click();
  await expect(page.locator('#certificate-out')).toContainText('Input refused');
  await page.locator('#certificate-p').fill('561');
  await page.getByRole('button',{name:'Generate proof'}).click();
  await expect(page.locator('#certificate-out')).toContainText('composite input');
});
test('chain squares and recovered factor independently agree',async({page})=>{await boot(page);await page.getByRole('button',{name:'Next square'}).click();await page.getByRole('button',{name:'Next square'}).click();await page.getByRole('button',{name:'Next square'}).click();const values=(await page.locator('[data-chain-value]').allTextContents()).map(BigInt);for(let i=1;i<values.length;i++)expect(values[i-1]**2n%561n).toBe(values[i]);const factor=BigInt((await page.locator('[data-factor]').getAttribute('data-factor'))!);expect(factor).toBe(gcd(values[values.length-2]-1n,561n));expect(factor*(561n/factor)).toBe(561n);await expect(page.locator('[data-verdict=chain]')).toContainText('COMPOSITE');await page.locator('#n').fill('563');await expect(page.locator('[data-verdict=chain]')).toHaveCount(0);await expect(page.locator('#chain-out')).toContainText('Retired: inputs changed');});
test('exhausted chain stops after s values',async({page})=>{await boot(page);await page.getByRole('button',{name:'15, base 2'}).click();await expect(page.locator('[data-chain-value]')).toHaveCount(1);await expect(page.locator('[data-verdict=chain]')).toContainText('COMPOSITE');});
test('Fermat negative claim and exact liar fractions',async({page})=>{await boot(page);await page.getByRole('tab',{name:/Count the liars/}).click();await page.getByRole('button',{name:'Count all bases'}).click();const data=page.locator('[data-count-n]');await expect(data).toBeAttached();const phi=Number(await data.getAttribute('data-phi')),f=Number(await data.getAttribute('data-fermat')),s=Number(await data.getAttribute('data-strong'));expect(phi).toBe(320);expect(f).toBe(phi);expect(s).toBe(10);await expect(page.locator('[data-verdict=fermat-negative]')).toContainText('Passing Fermat’s test for every coprime base does not show a number is prime.');await page.locator('#liar-n').selectOption('9');await page.getByRole('button',{name:'Count all bases'}).click();await expect(page.locator('[data-count-n]')).toHaveAttribute('data-strong','2');});
test('fixed list accepts a factored composite and states the limitation',async({page})=>{await boot(page);await page.getByRole('tab',{name:/Defeat fixed bases/}).click();await expect(page.locator('#fixed-out tbody tr')).toHaveCount(12);await expect(page.locator('#fixed-out td').filter({hasText:'No witness'})).toHaveCount(12);await expect(page.locator('[data-verdict=fixed-negative]')).toContainText('Passing Miller–Rabin with a fixed list of bases does not show a number is prime outside that list’s proven range.');const n=BigInt((await page.locator('[data-fixed-n]').textContent())!);expect(399165290221n*798330580441n).toBe(n);await page.locator('#fixture').dispatchEvent('input');await expect(page.locator('[data-verdict=fixed-negative]')).toBeVisible();});
test('density mean matches rows and estimate retains ln2',async({page})=>{await boot(page);await page.getByRole('tab',{name:/Prime density/}).click();await page.getByRole('button',{name:'Generate and measure'}).click();const data=page.locator('[data-mean]');await expect(data).toBeAttached();const tries=(await data.getAttribute('data-tries'))!.split(',').map(Number),mean=Number(await data.getAttribute('data-mean'));expect(tries.reduce((a,b)=>a+b,0)/tries.length).toBe(mean);await expect(page.locator('#gen-out')).toContainText((16*Math.log(2)/2).toFixed(2));});
test('probable-prime verdict is hedged and FIPS profile is accurately scoped',async({page})=>{test.setTimeout(120000);await boot(page);await page.getByRole('tab',{name:/1024-bit generation/}).click();await expect(page.locator('#panel')).toContainText('Table B.1 gives five');await expect(page.locator('#panel')).toContainText('Not a FIPS-conformant RSA key generator');await page.getByRole('button',{name:'Generate and measure'}).click();await expect(page.locator('[data-verdict=generation]')).toContainText('PROBABLY PRIME — no witness in 5 random bases',{timeout:90000});});
test('input refusal, tabs and no-op retirement',async({page})=>{await boot(page);await page.locator('#n').dispatchEvent('input');await expect(page.locator('[data-chain]')).toBeVisible();await page.locator('#n').fill('abc');await page.getByRole('button',{name:'Inspect chain'}).click();await expect(page.locator('#chain-out')).toContainText('Input refused');await page.getByRole('tab',{name:/Witness stepper/}).focus();await page.keyboard.press('ArrowRight');await expect(page.getByRole('tab',{name:/Count the liars/})).toHaveAttribute('aria-selected','true');await expect(page.locator('#chain-out')).toHaveCount(0);});

test('direct primality decisions do not display an uncomputed square chain', async ({page}) => {
  await boot(page);
  for (const [n, verdict] of [['3','PROVEN PRIME'],['4','COMPOSITE — even number'],['1','NEITHER PRIME NOR COMPOSITE']]) {
    await page.locator('#n').fill(n);
    await page.locator('#base').fill('1');
    await page.locator('#inspect').click();
    const out = page.locator('#chain-out');
    await expect(out).toContainText(verdict);
    await expect(out).toContainText('No modular squaring was needed');
    await expect(out).not.toContainText('Odd d');
    await expect(out.getByRole('button', {name:'Next square'})).toHaveCount(0);
  }
});

test('preset changes retire proof and square controls keep keyboard focus', async ({ page }) => {
  await boot(page);
  await page.locator('#preset-prime').click();
  const next = page.locator('#next');
  const back = page.locator('#back');
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(next).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(back).toBeFocused();
  await expect(page.locator('[data-verdict=chain]')).toContainText('PROVEN PRIME');
  await page.keyboard.press('Enter');
  await expect(back).toBeFocused();
  await expect(page.locator('[data-chain-value]')).toHaveCount(3);
  await next.click();
  await page.locator('#n').fill('561');
  await expect(page.locator('[data-verdict=chain]')).toHaveCount(0);
  await expect(page.locator('#chain-out')).toContainText('Retired: inputs changed');
});

test('an exact small-number check prevails over the generator’s probable result', async ({ page }) => {
  await page.addInitScript(() => {
    // Supply a deliberately inconsistent worker result to exercise the display guard.
    class CandidateWorker {
      onmessage: ((event: {data: {result: unknown[]}}) => void) | null = null;
      postMessage() {
        queueMicrotask(() => this.onmessage?.({data: {result: [
          {n: 65535n, tries: 1, sieved: 0, roundsRun: 40, bases: [2n], ms: 1},
        ]}}));
      }
      terminate() {}
    }
    Object.defineProperty(window, 'Worker', {value: CandidateWorker});
  });
  await boot(page);
  await page.getByRole('tab', {name: /Prime density/}).click();
  await page.getByRole('button', {name: 'Generate and measure'}).click();
  const result = page.locator('[data-verdict=generation]');
  await expect(result).toHaveClass(/alarm/);
  await expect(result).toContainText('COMPOSITE — independent trial division');
  await expect(result).toContainText('65535');
  await expect(result).not.toContainText('PROBABLY PRIME');
});
