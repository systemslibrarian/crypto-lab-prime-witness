import {test,expect} from '@playwright/test';import {boot,scan,watchPageErrors,expectBaselineNotStale,reportCollected} from './gate';
for(const width of [1280,320])test('WCAG states at '+width+'px',async({page})=>{test.setTimeout(900000);page.setDefaultTimeout(20_000);await page.setViewportSize({width,height:900});const errors=watchPageErrors(page);await boot(page);await scan(page,'arrival chain');await page.getByRole('button',{name:'Next square'}).click();await scan(page,'intermediate chain');await page.getByRole('button',{name:'Next square'}).click();await page.getByRole('button',{name:'Next square'}).click();await scan(page,'composite and factor');await page.locator('#n').fill('bad');await page.getByRole('button',{name:'Inspect chain'}).click();await scan(page,'input refusal');for(const tab of ['Count the liars','Defeat fixed bases','Prime density','Liar census','1024-bit generation','Prove a small prime']){await page.getByRole('tab',{name:new RegExp(tab)}).click();await scan(page,tab+' arrival');if(tab==='Count the liars'){await page.getByRole('button',{name:'Count all bases'}).click();await expect(page.locator('[data-count-n]')).toBeAttached();await scan(page,'liar results');}if(tab==='Prime density'){await page.getByRole('button',{name:'Generate and measure'}).click();await expect(page.locator('[data-mean]')).toBeAttached();await scan(page,'density results');}if(tab==='Liar census'){await page.getByRole('button',{name:'Enumerate composites'}).click();await expect(page.locator('.chart')).toBeVisible();await scan(page,'census chart');}}
 // The shared source disclosure lives in Witness stepper; the certificate
 // tab is last in the loop above and has its own visible references.
 await page.getByRole('tab',{name:'Witness stepper'}).click();await page.getByText('Sources and exact scope',{exact:true}).click();await scan(page,'sources expanded');await page.locator('.cl-skip-link').focus();await scan(page,'focused skip link');
 // The Challenge tab as it opens, then with every folded part open: the starter run, which
 // prints text, then a finished batch that wins, then a run that stopped on an error.
 await page.getByRole('tab',{name:'Challenge'}).click();await expect(page.locator('#challenge h2')).toBeVisible();await scan(page,'Challenge arrival');
 for(const summary of await page.locator('#challenge summary:visible').all())await summary.click();
 const state=page.locator('#student-state');
 await page.locator('#student-run').click();
 await expect(state).toHaveAttribute('data-state','complete',{timeout:120_000});
 await expect(page.locator('#student-wins')).toHaveText('0');
 await expect(page.locator('#student-output')).toBeVisible();
 await scan(page,'Challenge starter');
 await page.locator('#student-load-worked').click();
 await page.locator('#student-run').click();
 await expect(state).toHaveAttribute('data-state','complete',{timeout:120_000});
 await expect(page.locator('#student-wins')).toHaveText('10');
 await scan(page,'Challenge result');
 await page.locator('#student-code').fill('def build_input(oracle) -> bytes:\n    raise RuntimeError("stopped on purpose")\n');
 await page.locator('#student-run').click();
 await expect(state).toHaveAttribute('data-state','error',{timeout:120_000});
 await scan(page,'Challenge error');
 expect(errors).toEqual([]);expectBaselineNotStale();reportCollected();});
