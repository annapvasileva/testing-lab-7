const { test, expect } = require('@playwright/test');
const { registerAndLogin } = require('../helpers/basket');

test('smoke: after login Add to Basket is visible', async ({ page }) => {
  await registerAndLogin(page);
  await expect(page.getByRole('button', { name: 'Add to Basket' }).first()).toBeVisible();
});
