const { test, expect } = require('@playwright/test');
const {
  registerAndLogin,
  addProductToBasket,
  getCartBadgeCount,
  openBasket,
} = require('../helpers/basket');

test('smoke: after login Add to Basket is visible', async ({ page }) => {
  await registerAndLogin(page);
  await expect(page.getByRole('button', { name: 'Add to Basket' }).first()).toBeVisible();
});

test('T-1: add product to empty basket from product list', async ({ page }) => {
  const productName = 'Apple Juice (1000ml)';

  await registerAndLogin(page);
  await expect.poll(() => getCartBadgeCount(page)).toBe(0);

  await addProductToBasket(page, productName);
  await expect.poll(() => getCartBadgeCount(page)).toBe(1);

  await openBasket(page);
  await expect(page.getByText(productName, { exact: true })).toBeVisible();
  await expect(page.getByText('Total Price: 1.99¤')).toBeVisible();
});
