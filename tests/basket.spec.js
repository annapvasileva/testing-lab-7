const { test, expect } = require('@playwright/test');
const {
  registerAndLogin,
  addProductToBasket,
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
  dismissSnackbar,
  readCatalog,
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

async function expectEmptyBasket(page) {
  await expect(page.locator('mat-row')).toHaveCount(0);
  await expect.poll(() => getBasketTotalPrice(page)).toBe(0);
  await expect.poll(() => getCartBadgeCount(page)).toBe(0);
  await expect(page.getByRole('button', { name: 'Checkout', exact: true })).toBeDisabled();
}

async function findUpperBoundary(page, name) {
  await dismissSnackbar(page);
  const rejection = page.getByText(
    /You can order only up to \d+ items of this product\.|We are out of stock! Sorry for the inconvenience\./,
  );

  for (let attempt = 0; attempt < 100; attempt++) {
    const quantityBefore = await getBasketItemQuantity(page, name);
    const totalBefore = await getBasketTotalPrice(page);
    const badgeBefore = await getCartBadgeCount(page);
    await increaseBasketItemButton(page, name).click();

    await page.waitForFunction(({ productName, previousQuantity }) => {
      const row = [...document.querySelectorAll('mat-row')].find((element) => (
        element.querySelector('.mat-column-product')?.textContent.trim() === productName
      ));
      const quantity = Number(row?.querySelector('.mat-column-quantity')?.textContent.trim());
      const message = document.querySelector('mat-snack-bar-container')?.textContent || '';
      return (row && quantity !== previousQuantity)
        || /You can order only up to \d+ items of this product\.|We are out of stock! Sorry for the inconvenience\./.test(message);
    }, { productName: name, previousQuantity: quantityBefore }, { timeout: 5000 });

    if (await rejection.isVisible()) {
      await expect.poll(() => getBasketItemQuantity(page, name)).toBe(quantityBefore);
      await expect.poll(() => getBasketTotalPrice(page)).toBe(totalBefore);
      await expect.poll(() => getCartBadgeCount(page)).toBe(badgeBefore);
      return { maximum: quantityBefore, message: await rejection.innerText() };
    }

    await expect.poll(() => getBasketItemQuantity(page, name)).toBe(quantityBefore + 1);
  }

  throw new Error(`${name}: upper boundary not found within 100 increments`);
}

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

test('T-10: every catalog product has an upper quantity boundary', async ({ page }, testInfo) => {
  test.setTimeout(15 * 60_000);
  page.setDefaultTimeout(10_000);
  await registerBasketTestUser(page);
  const { products, total } = await readCatalog(page);
  expect(total).toBeGreaterThan(0);
  expect(products).toHaveLength(total);
  expect(new Set(products.map((product) => product.name)).size).toBe(total);
  const results = [];

  try {
    for (const product of products) {
      await test.step(product.name, async () => {
        const card = await findProductInCatalog(page, product.name);
        await dismissSnackbar(page);

        if (product.soldOut) {
          await card.getByRole('button', { name: 'Add to Basket', exact: true }).click();
          await expect(page.getByText('We are out of stock! Sorry for the inconvenience.', { exact: true })).toBeVisible();
          await openBasketForChecks(page);
          await expectEmptyBasket(page);
          results.push({ name: product.name, soldOut: true });
          return;
        }

        await addExactProductToBasket(page, product.name);
        await openBasketForChecks(page);
        await expect(page.locator('mat-row')).toHaveCount(1);
        await expect.poll(() => getBasketItemQuantity(page, product.name)).toBe(1);
        const boundary = await findUpperBoundary(page, product.name);
        expect(boundary.maximum).toBeGreaterThanOrEqual(1);
        results.push({ name: product.name, ...boundary });

        await removeBasketItem(page, product.name);
        await expectEmptyBasket(page);
      });
    }
  } finally {
    await testInfo.attach('quantity-boundaries.json', {
      body: Buffer.from(JSON.stringify(results, null, 2)),
      contentType: 'application/json',
    });
  }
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
