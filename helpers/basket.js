const { randomUUID } = require('node:crypto');
const { expect } = require('@playwright/test');

async function dismissOverlays(page) {
  await page.getByRole('button', { name: 'Close Welcome Banner' }).click({ timeout: 5000 }).catch(() => {});
  await page.getByRole('button', { name: 'dismiss cookie message' }).click({ timeout: 5000 }).catch(() => {});
}

async function openHome(page) {
  await page.goto('/#/');
  await dismissOverlays(page);
}

async function register(page, { email, password }) {
  await page.goto('/#/register');
  await dismissOverlays(page);

  await page.getByRole('textbox', { name: 'Email address field' }).fill(email);
  await page.getByRole('textbox', { name: 'Field for the password' }).fill(password);
  await page.getByRole('textbox', { name: 'Field to confirm the password' }).fill(password);

  const question = page.getByRole('combobox', { name: 'Selection list for the security question' });
  const firstOption = page.getByRole('option').first();
  // The field can receive clicks before Juice Shop finishes loading its options.
  await expect(async () => {
    if (await question.getAttribute('aria-expanded') !== 'true') await question.click();
    await expect(firstOption).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 5000 });
  await firstOption.click();
  await page.getByRole('textbox', { name: 'Field for the answer to the security question' }).fill('test-answer');

  await page.getByRole('button', { name: 'Button to complete the registration' }).click();
  await page.waitForURL(/\/#\/login/);
}

async function login(page, { email, password }) {
  await page.goto('/#/login');
  await dismissBasketTestOverlays(page);

  await page.getByRole('textbox', { name: 'Text field for the login email' }).fill(email);
  await page.getByRole('textbox', { name: 'Text field for the login password' }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.waitForURL(/\/#\/search/);
  await dismissBasketTestOverlays(page);
}

async function registerAndLogin(page) {
  const email = `cart-t1-t4-${Date.now()}@example.com`;
  const password = 'Test123!';
  await register(page, { email, password });
  await login(page, { email, password });
  return { email, password };
}

function productCard(page, name) {
  return page.locator('mat-card').filter({ hasText: name });
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function addProductToBasket(page, name) {
  const before = await getCartBadgeCount(page);
  await productCard(page, name).getByRole('button', { name: 'Add to Basket' }).click();
  await expectSnackbar(page, name);
  await page.waitForFunction(
    (count) => {
      const text = document.querySelector('button[aria-label="Show the shopping cart"]')?.innerText || '';
      const match = text.match(/(\d+)\s*$/);
      return match ? Number(match[1]) === count : false;
    },
    before + 1,
    { timeout: 10000 },
  );
}

async function expectSnackbar(page, name) {
  const pattern = new RegExp(`(Placed ${escapeRegExp(name)} into basket\\.|Added another ${escapeRegExp(name)} to basket\\.)`);
  await page.getByText(pattern).first().waitFor({ state: 'visible', timeout: 10000 });
}

function basketRow(page, name) {
  return page.locator('mat-row').filter({ hasText: name });
}

async function getBasketItemQuantity(page, name) {
  const text = await basketRow(page, name).locator('.mat-column-quantity').innerText();
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : NaN;
}

async function waitForBasketItemQuantity(page, name, expectedQty) {
    await page.waitForFunction(
        ({ productName, expected }) => {
            const rows = [...document.querySelectorAll('mat-row')];
            const row = rows.find((el) => el.innerText.includes(productName));

            if (!row) {
                return expected === 0;
            }

            const quantityText = row.querySelector('.mat-column-quantity')?.innerText || '';
            const match = quantityText.match(/\d+/);

            return match ? Number(match[0]) === expected : false;
        },
        { productName: name, expected: expectedQty },
        { timeout: 10000 },
    );
}

async function getBasketTotalPrice(page) {
  const text = await page.locator('#price').innerText();
  const match = text.replace(',', '.').match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : NaN;
}


async function increaseBasketItemQuantity(page, name) {
    const beforeQty = await getBasketItemQuantity(page, name);
    await increaseBasketItemButton(page, name).click();
    await waitForBasketItemQuantity(page, name, beforeQty + 1);
}

async function decreaseBasketItemQuantity(page, name) {
  const beforeQty = await getBasketItemQuantity(page, name);
  await basketRow(page, name).locator('.mat-column-quantity button').first().click();
  await page.waitForFunction(
    ({ productName, expectedQty }) => {
      const row = [...document.querySelectorAll('mat-row')].find((el) => el.innerText.includes(productName));
      if (!row) return false;
      const quantityText = row.querySelector('.mat-column-quantity')?.innerText || '';
      const match = quantityText.match(/\d+/);
      return match ? Number(match[0]) === expectedQty : false;
    },
    { productName: name, expectedQty: beforeQty - 1 },
    { timeout: 10000 },
  );
}

async function tryDecreaseBasketItemQuantity(page, name) {
    const row = basketRow(page, name).first();
    const minusButton = row.locator('.mat-column-quantity button').first();

    if (await minusButton.isEnabled()) {
        await minusButton.click();
    }
}

function cartButton(page) {
  return page.getByRole('button', { name: 'Show the shopping cart' });
}

async function getCartBadgeCount(page) {
  const text = await cartButton(page).innerText();
  const match = text.match(/(\d+)\s*$/);
  return match ? Number(match[1]) : NaN;
}

async function openBasket(page) {
  await cartButton(page).click();
  await page.waitForURL(/\/#\/basket/);
  await dismissBasketTestOverlays(page);
}

async function registerBasketTestUser(page) {
  const email = `cart-${randomUUID()}@example.com`;
  const password = 'Test123!';
  await register(page, { email, password });
  await login(page, { email, password });
  return { email, password };
}

async function dismissBasketTestOverlays(page) {
  await page.getByRole('button', { name: 'Back to homepage' }).waitFor({ state: 'visible' });
  for (const name of ['Close Welcome Banner', 'dismiss cookie message']) {
    const button = page.getByRole('button', { name, exact: true });
    if (await button.isVisible()) await button.click();
  }
}

async function expectEmptyBasket(page) {
  await expect(page.locator('mat-row')).toHaveCount(0);
  await expect.poll(() => getBasketTotalPrice(page)).toBe(0);
  await expect.poll(() => getCartBadgeCount(page)).toBe(0);
  await expect(page.getByRole('button', { name: 'Checkout', exact: true })).toBeDisabled();
}

function exactBasketRow(page, name) {
  return page.locator('mat-row').filter({
    has: page.getByText(name, { exact: true }),
  });
}

async function addExactProductToBasket(page, name) {
  const before = await getCartBadgeCount(page);
  const card = page.getByRole('article').filter({
    has: page.getByText(name, { exact: true }),
  });
  await card.getByRole('button', { name: 'Add to Basket', exact: true }).click();
  await expectSnackbar(page, name);
  await expect.poll(() => getCartBadgeCount(page)).toBe(before + 1);
}

function increaseBasketItemButton(page, name) {
  return exactBasketRow(page, name).locator('.mat-column-quantity button').nth(1);
}

async function removeBasketItem(page, name) {
  const row = exactBasketRow(page, name);
  await row.locator('.mat-column-remove button').click();
  await row.waitFor({ state: 'detached' });
}

async function dismissSnackbar(page) {
  const close = page.getByRole('button', { name: 'X', exact: true }).last();
  if (await close.isVisible()) {
    await close.click();
    await close.waitFor({ state: 'hidden' });
  }
}

async function openCatalog(page) {
  await page.goto('/#/search');
  await dismissBasketTestOverlays(page);
  await page.getByRole('article').first().waitFor({ state: 'visible' });
}

async function nextCatalogPage(page) {
  const range = page.getByRole('status');
  const before = await range.innerText();
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(range).not.toHaveText(before);
  await page.getByRole('article').first().waitFor({ state: 'visible' });
}

async function readCatalog(page) {
  await openCatalog(page);
  const range = page.getByRole('status');
  await expect(range).toHaveText(/\d+\s*[–-]\s*\d+\s+of\s+\d+/);
  const total = Number((await range.innerText()).match(/of\s+(\d+)/)[1]);
  await page.getByRole('combobox', { name: 'Items per page:' }).press('Space');
  const largestPage = page.getByRole('option').last();
  const pageSize = Number(await largestPage.innerText());
  await largestPage.click();
  await expect(page.getByRole('article')).toHaveCount(Math.min(total, pageSize));
  const products = [];

  while (true) {
    for (const card of await page.getByRole('article').all()) {
      products.push({
        name: await card.getByRole('img').getAttribute('alt'),
        soldOut: await card.getByText('Sold Out', { exact: true }).isVisible(),
      });
    }
    if (!(await page.getByRole('button', { name: 'Next page', exact: true }).isEnabled())) break;
    await nextCatalogPage(page);
  }

  return { products, total };
}

async function findProductInCatalog(page, name) {
  await openCatalog(page);
  const card = page.getByRole('article').filter({
    has: page.getByText(name, { exact: true }),
  });
  while (!(await card.isVisible())) {
    if (!(await page.getByRole('button', { name: 'Next page', exact: true }).isEnabled())) {
      throw new Error(`Product not found in catalog: ${name}`);
    }
    await nextCatalogPage(page);
  }
  return card;
}

async function getBasketItems(page) {
  return page.locator('mat-row').evaluateAll((rows) => rows.map((row) => ({
    name: row.querySelector('.mat-column-product').textContent.trim(),
    quantity: Number(row.querySelector('.mat-column-quantity').textContent.trim()),
    unitPrice: Number(row.querySelector('.mat-column-price').textContent.trim().replace('¤', '').replace(',', '.')),
  })).sort((a, b) => a.name.localeCompare(b.name)));
}

async function proceedToOrderSummary(page) {
  await page.getByRole('button', { name: 'Checkout', exact: true }).click();
  await page.waitForURL(/\/#\/address\/select$/);
  await page.getByRole('button', { name: 'Add New Address', exact: true }).click();

  for (const [name, value] of Object.entries({
    Name: 'Lab Test',
    Country: 'Test Country',
    'ZIP Code': '123456',
    Address: 'Test Street 7',
    City: 'Test City',
    State: 'Test State',
  })) {
    await page.getByRole('textbox', { name, exact: true }).fill(value);
  }
  await page.getByRole('spinbutton', { name: 'Mobile Number' }).fill('1234567890');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('radio').check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  await page.getByRole('row').filter({ hasText: 'One Day Delivery' }).getByRole('radio').check();
  await page.getByRole('button', { name: 'Proceed to delivery method selection', exact: true }).click();
  await page.getByRole('button', { name: 'Add new card Add a credit or debit card', exact: true }).click();
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Lab Test');
  await page.getByRole('spinbutton', { name: 'Card Number' }).fill('4242424242424242');
  await page.getByLabel('Expiry Month', { exact: true }).selectOption({ label: '12' });
  const expiryYear = page.getByLabel('Expiry Year', { exact: true });
  await expiryYear.selectOption(await expiryYear.locator('option').last().getAttribute('value'));
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('radio').check();
  await page.getByRole('button', { name: 'Proceed to review', exact: true }).click();
  await page.waitForURL(/\/#\/order-summary$/);
}

function summaryAmount(page, label) {
  return page.getByRole('row').filter({
    has: page.getByRole('cell', { name: label, exact: true }),
  }).getByRole('cell').last();
}

module.exports = {
  dismissOverlays,
  openHome,
  register,
  login,
  registerAndLogin,
  productCard,
  addProductToBasket,
  expectSnackbar,
  cartButton,
  getCartBadgeCount,
  openBasket,
  basketRow,
  getBasketItemQuantity,
  getBasketTotalPrice,
  decreaseBasketItemQuantity,
  increaseBasketItemQuantity,
  tryDecreaseBasketItemQuantity,
  registerBasketTestUser,
  openBasketForChecks: openBasket,
  expectEmptyBasket,
  addExactProductToBasket,
  increaseBasketItemButton,
  removeBasketItem,
  dismissSnackbar,
  readCatalog,
  findProductInCatalog,
  getBasketItems,
  proceedToOrderSummary,
  summaryAmount,
};
