const { test, expect } = require('@playwright/test');
const {
  registerBasketTestUser,
  readCatalog,
  findProductInCatalog,
  dismissSnackbar,
  addExactProductToBasket,
  openBasketForChecks,
  getBasketItemQuantity,
  getBasketTotalPrice,
  getCartBadgeCount,
  increaseBasketItemButton,
  removeBasketItem,
  expectEmptyBasket,
} = require('../helpers/basket');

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
    await expect.poll(() => getCartBadgeCount(page)).toBe(badgeBefore + 1);
  }

  throw new Error(`${name}: upper boundary not found within 100 increments`);
}

test('T-10: every catalog product has an upper quantity boundary', { tag: '@catalog' }, async ({ page }, testInfo) => {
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
