const { test, expect } = require('@playwright/test');
const {
  registerAndLogin,
  addProductToBasket,
  cartButton,
  getCartBadgeCount,
  openBasket,
  getBasketItemQuantity,
  getBasketTotalPrice,
  decreaseBasketItemQuantity,
  registerBasketTestUser,
  openBasketForChecks,
  addExactProductToBasket,
  increaseBasketItemButton,
  removeBasketItem,
  expectEmptyBasket,
  findProductInCatalog,
  getBasketItems,
  proceedToOrderSummary,
  summaryAmount,
  increaseBasketItemQuantity,
  tryDecreaseBasketItemQuantity,
  basketRow,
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

test('T-5: increase quantity from 1 to 2 updates quantity, total price and badge', async ({ page }) => {
    const productName = 'Apple Juice (1000ml)';

    await registerAndLogin(page, 'cart-t5');

    await addProductToBasket(page, productName);

    await openBasket(page);

    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(1);

    const totalBefore = await getBasketTotalPrice(page);
    expect(totalBefore).toBe(1.99);

    await increaseBasketItemQuantity(page, productName);

    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(2);
    await expect.poll(() => getBasketTotalPrice(page)).toBe(3.98);
    await expect.poll(() => getCartBadgeCount(page)).toBe(2);

    await expect(basketRow(page, productName)).toHaveCount(1);
});

test('T-6: remove all units of a product using delete button', async ({ page }) => {
    const productName = 'Apple Juice (1000ml)';

    await registerAndLogin(page, 'cart-t6');

    await addProductToBasket(page, productName);
    await addProductToBasket(page, productName);

    await openBasket(page);

    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(2);
    await expect.poll(() => getBasketTotalPrice(page)).toBe(3.98);
    await expect.poll(() => getCartBadgeCount(page)).toBe(2);

    await removeBasketItem(page, productName);

    await expect(basketRow(page, productName)).toHaveCount(0);
    await expect.poll(() => getCartBadgeCount(page)).toBe(0);
    await expect.poll(() => getBasketTotalPrice(page)).toBe(0);
});

test('T-7: decrease quantity from 5 to 4 updates total price correctly', async ({ page }) => {
    const productName = 'Apple Juice (1000ml)';

    await registerAndLogin(page, 'cart-t7');

    for (let i = 0; i < 5; i++) {
        await addProductToBasket(page, productName);
    }

    await openBasket(page);

    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(5);

    await expect.poll(() => getBasketTotalPrice(page)).toBe(9.95);

    await decreaseBasketItemQuantity(page, productName);

    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(4);

    await expect.poll(() => getBasketTotalPrice(page)).toBe(7.96);

    await expect.poll(() => getCartBadgeCount(page)).toBe(4);

    await expect(basketRow(page, productName)).toHaveCount(1);
});

test('T-8: quantity cannot be decreased below 1', async ({ page }) => {
    const productName = 'Apple Juice (1000ml)';

    await registerAndLogin(page, 'cart-t8');

    await addProductToBasket(page, productName);

    await openBasket(page);

    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(1);

    const totalBefore = await getBasketTotalPrice(page);
    expect(totalBefore).toBe(1.99);

    await tryDecreaseBasketItemQuantity(page, productName);

    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(1);
    await expect.poll(() => getBasketTotalPrice(page)).toBe(totalBefore);
    await expect.poll(() => getCartBadgeCount(page)).toBe(1);

    await expect(basketRow(page, productName)).toHaveCount(1);
});

test('T-9: cannot increase Apple Juice quantity above 5', async ({ page }) => {
  const productName = 'Apple Juice (1000ml)';
  await registerBasketTestUser(page);
  await addExactProductToBasket(page, productName);
  await openBasketForChecks(page);
  await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(1);

  for (let quantity = 2; quantity <= 5; quantity++) {
    await increaseBasketItemButton(page, productName).click();
    await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(quantity);
  }
  await expect.poll(() => getBasketTotalPrice(page)).toBe(9.95);
  await expect.poll(() => getCartBadgeCount(page)).toBe(5);

  await increaseBasketItemButton(page, productName).click();
  await expect(page.getByText('You can order only up to 5 items of this product.', { exact: true })).toBeVisible();
  await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(5);
  await expect.poll(() => getBasketTotalPrice(page)).toBe(9.95);
  await expect.poll(() => getCartBadgeCount(page)).toBe(5);
  await expect(page.locator('mat-row')).toHaveCount(1);
});

test('T-11: checkout preserves products, quantities and item prices', async ({ page }) => {
  test.setTimeout(120_000);
  const productA = 'Apple Juice (1000ml)';
  const productB = 'Apple Pomace';
  await registerBasketTestUser(page);
  await addExactProductToBasket(page, productA);
  await addExactProductToBasket(page, productA);
  await addExactProductToBasket(page, productB);
  await openBasketForChecks(page);

  await expect(page.locator('mat-row')).toHaveCount(2);
  const expectedItems = [
    { name: productA, quantity: 2, unitPrice: 1.99 },
    { name: productB, quantity: 1, unitPrice: 0.89 },
  ];
  await expect.poll(() => getBasketItems(page)).toEqual(expectedItems);
  await expect.poll(() => getBasketTotalPrice(page)).toBe(4.87);
  const basketItems = await getBasketItems(page);
  const basketTotal = await getBasketTotalPrice(page);

  await proceedToOrderSummary(page);

  await expect(page.locator('mat-row')).toHaveCount(2);
  await expect.poll(() => getBasketItems(page)).toEqual(basketItems);
  await expect(summaryAmount(page, 'Items')).toHaveText(`${basketTotal.toFixed(2)}¤`);
  await expect(summaryAmount(page, 'Delivery')).toHaveText('0.99¤');
  await expect(summaryAmount(page, 'Promotion')).toHaveText('0.00¤');
  await expect(summaryAmount(page, 'Total Price')).toHaveText('5.86¤');
});

test('T-12: checkout is disabled for an empty basket and after removing the last item', async ({ page }) => {
  const productName = 'Apple Juice (1000ml)';
  await registerBasketTestUser(page);
  await openBasketForChecks(page);
  await expectEmptyBasket(page);

  await findProductInCatalog(page, productName);
  await addExactProductToBasket(page, productName);
  await openBasketForChecks(page);
  await expect(page.locator('mat-row')).toHaveCount(1);
  await expect.poll(() => getBasketItemQuantity(page, productName)).toBe(1);
  await expect(page.getByRole('button', { name: 'Checkout', exact: true })).toBeEnabled();

  await removeBasketItem(page, productName);
  await expectEmptyBasket(page);
});

test('T-13: adding a different product increases the basket total by its price', async ({ page }) => {
  const juice = 'Apple Juice (1000ml)';
  const pomace = 'Apple Pomace';
  await registerBasketTestUser(page);
  await addExactProductToBasket(page, juice);
  await addExactProductToBasket(page, juice);
  await openBasketForChecks(page);
  await expect.poll(() => getBasketItemQuantity(page, juice)).toBe(2);
  await expect.poll(() => getBasketTotalPrice(page)).toBe(3.98);

  await findProductInCatalog(page, pomace);
  await addExactProductToBasket(page, pomace);
  await openBasketForChecks(page);
  await expect.poll(() => getBasketItems(page)).toEqual([
    { name: juice, quantity: 2, unitPrice: 1.99 },
    { name: pomace, quantity: 1, unitPrice: 0.89 },
  ]);
  await expect.poll(() => getBasketTotalPrice(page)).toBe(4.87);
});

test('T-14: basket total displays exactly two decimal places', async ({ page }) => {
  const juice = 'Apple Juice (1000ml)';
  const smoothie = 'Basil Smoothie';
  await registerBasketTestUser(page);
  await addExactProductToBasket(page, juice);
  await addExactProductToBasket(page, juice);
  await findProductInCatalog(page, smoothie);
  await addExactProductToBasket(page, smoothie);
  await openBasketForChecks(page);

  await expect.poll(() => getBasketItems(page)).toEqual([
    { name: juice, quantity: 2, unitPrice: 1.99 },
    { name: smoothie, quantity: 1, unitPrice: 2.99 },
  ]);
  await expect(page.locator('#price')).toHaveText('Total Price: 6.97¤');
});

test('T-15: empty basket badge shows zero after login and reload', async ({ page }) => {
  await registerBasketTestUser(page);
  const badge = cartButton(page).locator('.fa-layers-counter');
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText('0');

  await openBasketForChecks(page);
  await expectEmptyBasket(page);
  await page.reload();
  await expectEmptyBasket(page);
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText('0');
});

test('T-16: basket badge counts all units and subtracts the entire removed row', async ({ page }) => {
  const juice = 'Apple Juice (1000ml)';
  const pomace = 'Apple Pomace';
  await registerBasketTestUser(page);
  await addExactProductToBasket(page, juice);
  await addExactProductToBasket(page, juice);
  await addExactProductToBasket(page, pomace);
  await openBasketForChecks(page);

  await expect(page.locator('mat-row')).toHaveCount(2);
  await expect.poll(() => getBasketItemQuantity(page, juice)).toBe(2);
  await expect.poll(() => getBasketItemQuantity(page, pomace)).toBe(1);
  await expect.poll(() => getCartBadgeCount(page)).toBe(3);

  await removeBasketItem(page, juice);
  await expect(page.locator('mat-row')).toHaveCount(1);
  await expect.poll(() => getBasketItemQuantity(page, pomace)).toBe(1);
  await expect.poll(() => getCartBadgeCount(page)).toBe(1);
});
