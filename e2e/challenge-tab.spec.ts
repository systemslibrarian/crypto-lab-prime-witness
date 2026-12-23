import { expect, test } from '@playwright/test';

/** The Challenge is the last tab of this lab. These tests cover the tab. challenge.spec.ts covers what is inside it. */

test('the Challenge is the last tab and is reached with the keyboard', async ({ page }) => {
  await page.goto('.');
  const [first, last] = [page.getByRole('tab').first(), page.getByRole('tab').last()];
  // The tabs are the exhibit strip: the number 08 is shown but aria-hidden, so the tab is named by its title alone.
  await expect(last).toHaveText('08 Challenge');
  await expect(last).toHaveAccessibleName('Challenge');
  await expect(page.locator('#panel-challenge')).toBeHidden();

  await first.focus();
  await page.keyboard.press('End');
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel-challenge')).toBeVisible();
  await expect(page.locator('#panel')).toBeHidden();

  await page.keyboard.press('ArrowRight');
  await expect(first).toBeFocused();
  await expect(page.locator('#panel')).toBeVisible();
  await expect(page.locator('#panel-challenge')).toBeHidden();
  await page.keyboard.press('ArrowLeft');
  await expect(last).toBeFocused();
  await expect(page.locator('#panel-challenge')).toBeVisible();
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  await expect(page.locator('#panel-challenge')).toBeHidden();
});

test('the address follows the tab, and a program survives a change of tab', async ({ page }) => {
  await page.goto('.');
  const challenge = page.getByRole('tab', { name: 'Challenge' });
  await challenge.click();
  await expect(page).toHaveURL(/#challenge$/);
  await page.locator('#student-code').fill('# my own program\n');

  await page.getByRole('tab', { name: /Defeat fixed bases/ }).click();
  await expect(page).not.toHaveURL(/#/);
  await expect(page.locator('[data-verdict=fixed-negative]')).toBeVisible();

  await challenge.click();
  await expect(page).toHaveURL(/#challenge$/);
  await expect(page.locator('#student-code')).toHaveValue('# my own program\n');
});

test('links to the Challenge open its tab at page load and on an open page', async ({ page }) => {
  const opened = async (): Promise<void> => {
    await expect(page.getByRole('tab', { name: 'Challenge' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#panel')).toBeHidden();
    await expect(page.locator('#challenge h2')).toBeInViewport();
  };
  for (const name of ['challenge', 'student-adversary', 'attack-challenge']) {
    await page.goto('about:blank');
    await page.goto(`./#${name}`);
    await opened();
    await page.getByRole('tab', { name: /Witness stepper/ }).click();
    await page.evaluate((hash) => { location.hash = hash; }, name);
    await opened();
    await expect(page).toHaveURL(/#challenge$/);
  }

  await page.locator('#student-code').fill('# a program from a classmate\n');
  await page.locator('#student-share').click();
  const link = new URL(await page.locator('#student-share-link').inputValue());
  for (const start of [`./${link.hash}`, '.']) {
    await page.goto('about:blank');
    await page.goto(start);
    if (start === '.') await page.evaluate((hash) => { location.hash = hash; }, link.hash);
    await opened();
    await expect(page.locator('#student-code')).toHaveValue('# a program from a classmate\n');
    await page.getByRole('tab', { name: /Witness stepper/ }).click();
    await expect(page).not.toHaveURL(/#/);
  }
});
