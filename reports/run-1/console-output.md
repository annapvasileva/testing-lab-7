```
PS D:\Рабочий стол\testing7lab> npm run test:full                                                                                            

> testing-lab-7@1.0.0 test:full
> playwright test


Running 17 tests using 2 workers

  ok  1 tests\basket.spec.js:26:1 › smoke: after login Add to Basket is visible (2.7s)
      2 tests\basket-catalog.spec.js:51:1 › T-10: every catalog product has an upper quantity boundary › Berry Juice (1000ml) @catalog
  ok  3 tests\basket.spec.js:31:1 › T-1: add product to empty basket from product list (2.5s)
  ok  4 tests\basket.spec.js:45:1 › T-2: add different product to non-empty basket (3.2s)
  ok  5 tests\basket.spec.js:62:1 › T-3: add same product again increases quantity (3.0s)
  ok  6 tests\basket.spec.js:79:1 › T-4: decrease quantity by one reduces total price (3.8s)
  ok  7 tests\basket.spec.js:99:1 › T-5: increase quantity from 1 to 2 updates quantity, total price and badge (3.6s)
  ok  8 tests\basket.spec.js:122:1 › T-6: remove all units of a product using delete button (3.6s)
  ok  9 tests\basket.spec.js:143:1 › T-7: decrease quantity from 5 to 4 updates total price correctly (4.8s)
  ok 10 tests\basket.spec.js:169:1 › T-8: quantity cannot be decreased below 1 (3.1s)
  ok 11 tests\basket.spec.js:192:1 › T-9: cannot increase Apple Juice quantity above 5 (4.6s)
  ok 12 tests\basket.spec.js:214:1 › T-11: checkout preserves products, quantities and item prices (10.3s)
  ok 13 tests\basket.spec.js:244:1 › T-12: checkout is disabled for an empty basket and after removing the last item (3.5s)
  ok 14 tests\basket.spec.js:261:1 › T-13: adding a different product increases the basket total by its price (4.2s)
  x  15 tests\basket.spec.js:281:1 › T-14: basket total displays exactly two decimal places (8.9s)
  ok  2 tests\basket-catalog.spec.js:51:1 › T-10: every catalog product has an upper quantity boundary @catalog (9.4m)
  ok 16 tests\basket.spec.js:298:1 › T-15: empty basket badge shows zero after login and reload (2.5s)
  ok 17 tests\basket.spec.js:312:1 › T-16: basket badge counts all units and subtracts the entire removed row (4.1s)


  1) tests\basket.spec.js:281:1 › T-14: basket total displays exactly two decimal places ───────────

    Error: expect(locator).toHaveText(expected) failed

    Locator:  locator('#price')
    Expected: "Total Price: 6.97¤"
    Received: "Total Price: 6.970000000000001¤"
    Timeout:  5000ms

    Call log:
      - Expect "toHaveText" locator('#price') with timeout 5000ms
      - waiting for locator('#price')
        14 × locator resolved to <div id="price" _ngcontent-ng-c125060177="">Total Price: 6.970000000000001¤</div>
           - unexpected value "Total Price: 6.970000000000001¤"


      293 |     { name: smoothie, quantity: 1, unitPrice: 2.99 },
      294 |   ]);
    > 295 |   await expect(page.locator('#price')).toHaveText('Total Price: 6.97¤');
          |                                        ^
      296 | });
      297 |
      298 | test('T-15: empty basket badge shows zero after login and reload', async ({ page }) => {
        at D:\Рабочий стол\testing7lab\tests\basket.spec.js:295:40

    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    test-results\basket-T-14-basket-total-displays-exactly-two-decimal-places\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────

    Error Context: test-results\basket-T-14-basket-total-displays-exactly-two-decimal-places\error-context.md

    attachment #3: trace (application/zip) ─────────────────────────────────────────────────────────
    test-results\basket-T-14-basket-total-displays-exactly-two-decimal-places\trace.zip
    Usage:

        npx playwright show-trace test-results\basket-T-14-basket-total-displays-exactly-two-decimal-places\trace.zip

    ────────────────────────────────────────────────────────────────────────────────────────────────

  Slow test file: tests\basket-catalog.spec.js (9.4m)
  Consider running tests from slow files in parallel. See: https://playwright.dev/docs/test-parallel
  1 failed
    tests\basket.spec.js:281:1 › T-14: basket total displays exactly two decimal places ────────────
  16 passed (9.5m)

To open last HTML report run:

  npx playwright show-report

```