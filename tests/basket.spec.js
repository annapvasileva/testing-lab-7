const { test, expect } = require('@playwright/test');
const {
  registerAndLogin,
  addProductToBasket,
  getCartBadgeCount,
  openBasket,
  getBasketItemQuantity,
  getBasketTotalPrice,
  decreaseBasketItemQuantity,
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

test('T-2: add different product to non-empty basket', async ({ page }) => {
  const productA = 'Apple Juice (1000ml)';
  const productB = 'Apple Pomace';

  await registerAndLogin(page);
  await addProductToBasket(page, productA);
  await expect.poll(() => getCartBadgeCount(page)).toBe(1);

  await addProductToBasket(page, productB);
  await expect.poll(() => getCartBadgeCount(page)).toBe(2);

  await openBasket(page);
  await expect(page.getByText(productA, { exact: true })).toBeVisible();
  await expect(page.getByText(productB, { exact: true })).toBeVisible();
  await expect(page.getByText('Total Price: 2.88¤')).toBeVisible();
});

test('T-3: add same product again increases quantity', async ({ page }) => {
  const productName = 'Apple Juice (1000ml)';

  await registerAndLogin(page);
  await addProductToBasket(page, productName);
  await expect.poll(() => getCartBadgeCount(page)).toBe(1);

  await addProductToBasket(page, productName);
  await expect.poll(() => getCartBadgeCount(page)).toBe(2);

  await openBasket(page);
  await expect(page.getByText(productName, { exact: true })).toBeVisible();
  await expect(page.locator('mat-row').filter({ hasText: productName })).toHaveCount(1);
  await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(2);
  await expect(page.getByText('Total Price: 3.98¤')).toBeVisible();
});

test('T-4: decrease quantity by one reduces total price', async ({ page }) => {
  const productName = 'Apple Juice (1000ml)';

  await registerAndLogin(page);
  await addProductToBasket(page, productName);
  await addProductToBasket(page, productName);
  await openBasket(page);

  await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(2);
  const totalBefore = await getBasketTotalPrice(page);
  expect(totalBefore).toBe(3.98);

  await decreaseBasketItemQuantity(page, productName);

  await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(1);
  await expect.poll(() => getBasketTotalPrice(page)).toBeLessThan(totalBefore);
  await expect.poll(() => getBasketTotalPrice(page)).toBe(1.99);
  await expect.poll(() => getCartBadgeCount(page)).toBe(1);
});
