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

  await page.getByRole('combobox', { name: 'Selection list for the security question' }).click();
  await page.getByRole('option').first().click();
  await page.getByRole('textbox', { name: 'Field for the answer to the security question' }).fill('test-answer');

  await page.getByRole('button', { name: 'Button to complete the registration' }).click();
  await page.waitForURL(/\/#\/login/);
}

async function login(page, { email, password }) {
  await page.goto('/#/login');
  await dismissOverlays(page);

  await page.getByRole('textbox', { name: 'Text field for the login email' }).fill(email);
  await page.getByRole('textbox', { name: 'Text field for the login password' }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.waitForURL(/\/#\/search/);
  await dismissOverlays(page);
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

async function addProductToBasket(page, name) {
  await productCard(page, name).getByRole('button', { name: 'Add to Basket' }).click();
  await expectSnackbar(page, name);
}

async function expectSnackbar(page, name) {
  await page.getByText(`Placed ${name} into basket.`).first().waitFor({ state: 'visible', timeout: 10000 });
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
  await dismissOverlays(page);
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
};
