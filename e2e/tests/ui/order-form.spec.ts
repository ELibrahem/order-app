import { test, expect } from '@playwright/test';

test('a valid order is placed and confirmed as PAID', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('Customer ID').fill('STUDENT_ID');
  await page.getByLabel('Quantity').fill('2');
  await page.getByLabel('Unit price').fill('30');
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByText('Order PAID')).toBeVisible();
});

test('an invalid quantity shows the error message', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('Customer ID').fill('STUDENT_ID');
  await page.getByLabel('Quantity').fill('0');
  await page.getByLabel('Unit price').fill('30');
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByText('Request rejected: Quantity must be positive')).toBeVisible();
});
