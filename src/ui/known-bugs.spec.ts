import { expect } from '@playwright/test';
import { customer, deliveryDetails, kadai, loafTin, owner, tawa } from '../support/test-data';
import { test } from '../support/ui-fixtures';

test.describe('Verified defects', { tag: '@known-bug' }, () => {
  test('KW-001: line totals and subtotal reflect the number of items', async ({ shop }) => {
    await shop.product.open(loafTin.id);
    await shop.product.addToCart('2');
    const cart = await shop.header.openCart();
    await expect(cart.quantityFor(loafTin.name)).toHaveValue('2');
    await expect.soft(cart.lineTotal(loafTin.name)).toHaveText(/[₹$]1,480/);
    const checkout = await cart.openCheckout();
    await expect(checkout.itemRow(loafTin.name)).toContainText('₹1,480');
    await expect(checkout.summary).toContainText(/Subtotal\s+₹1,480/);
  });

  test('KW-002: advertised GST-inclusive pricing is not added to a second time', async ({ shop }) => {
    await shop.product.open(kadai.id);
    await shop.product.addToCart();
    await expect(shop.product.inclusiveGstNote).toBeVisible();
    const cart = await shop.header.openCart();
    await expect(cart.content).toContainText(/(?<![a-z])Total\s+[₹$]2,450\b/);
  });

  test('KW-003: cart keeps the INR currency shown throughout the storefront', async ({ shop }) => {
    await shop.product.open(loafTin.id);
    await shop.product.addToCart();
    const cart = await shop.header.openCart();
    await expect(cart.itemRow(loafTin.name)).toContainText('₹740');
  });

  test('KW-004: zero quantity cannot create a priced cart line', async ({ shop }) => {
    await shop.product.open(loafTin.id);
    await shop.product.addToCart('0');
    const cart = await shop.header.openCart();
    await expect(cart.emptyHeading).toBeVisible();
  });

  test('KW-005: quantity above the displayed stock is not retained in the cart', async ({ shop }) => {
    await shop.product.open(kadai.id);
    const stock = await shop.product.displayedStock();
    await shop.product.addToCart(String(stock + 1));
    const cart = await shop.header.openCart();
    const quantity = cart.quantityFor(kadai.name);
    if (await quantity.count()) {
      expect(Number(await quantity.inputValue())).toBeLessThanOrEqual(stock);
    } else {
      await expect(cart.emptyHeading).toBeVisible();
    }
  });

  test('KW-006: featured pagination shows every API SKU exactly once', async ({ request, shop }) => {
    const response = await request.get('/api/products');
    expect(response.ok()).toBe(true);
    const { products }: { products: { id: string }[] } = await response.json();
    const expected = products.map(({ id }) => id).sort();
    const shown: string[] = [];

    await shop.catalog.open();
    const next = shop.catalog.nextButton;
    for (let pageNumber = 1; pageNumber <= products.length; pageNumber++) {
      await expect(shop.catalog.pageIndicator(pageNumber)).toBeVisible();
      shown.push(...await shop.catalog.productSkus());
      if (await next.isDisabled()) break;
      await next.click();
    }
    expect(shown.sort()).toEqual(expected);
  });

  test('KW-007: typing a product name replaces loading with search results', async ({ shop }) => {
    await shop.catalog.open();
    await shop.catalog.searchFor('kadai');
    await expect(shop.catalog.productLink(kadai.name)).toBeVisible();
  });

  test('KW-008: owner can restock an item and see the new count', async ({ shop }) => {
    await shop.login.signIn(owner);
    const inventory = await shop.header.openInventory();
    const stock = inventory.stockFor(tawa.id);
    await expect(stock).toHaveText('0');
    await inventory.restock(tawa.id);
    await expect(stock).toHaveText(/^[1-9]\d*$/);
  });

  test('KW-009: keyboard focus enters the care dialog and Escape dismisses it', async ({ page, shop }) => {
    await shop.product.open(kadai.id);
    await shop.product.openCareGuideWithKeyboard();
    const dialog = shop.product.careDialog;
    await expect(dialog).toBeVisible();
    await expect.soft(shop.product.focusedCareDialogElement).toHaveCount(1, { timeout: 1_000 });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('KW-010: unsigned reviewers are not labeled verified buyers', async ({ shop }) => {
    await shop.product.open(kadai.id);
    await expect(shop.header.signInLink).toBeVisible();
    await shop.product.postReview('QA practice review; no purchase was made.');
    await expect(shop.product.verifiedBuyerLabel).toHaveCount(0);
  });

  test('KW-011: cash on delivery is not presented as already paid', async ({ shop }) => {
    await shop.product.open(loafTin.id);
    await shop.product.addToCart();
    const cart = await shop.header.openCart();
    const checkout = await cart.openCheckout();
    await checkout.fillDeliveryDetails(deliveryDetails);
    await checkout.placeOrder();
    await expect(shop.confirmation.heading).toBeVisible();
    await expect(shop.confirmation.paidLabel).toHaveCount(0);
  });

  test('KW-012: checkout rejects alphabetic mobile and PIN values', async ({ shop }) => {
    await shop.product.open(loafTin.id);
    await shop.product.addToCart();
    const cart = await shop.header.openCart();
    const checkout = await cart.openCheckout();
    await checkout.fillDeliveryDetails({ ...deliveryDetails, phone: 'abc', pin: 'abc' });
    await checkout.placeOrder();
    await expect(checkout.heading).toBeVisible();
  });

  test('KW-013: an applied promo is retained in the checkout summary', async ({ shop }) => {
    await shop.product.open(loafTin.id);
    await shop.product.addToCart();
    const cart = await shop.header.openCart();
    await cart.applyPromo('SAVE10');
    await expect(cart.discountFor('SAVE10')).toBeVisible();
    const checkout = await cart.openCheckout();
    await expect(checkout.summary).toContainText(/SAVE10|Discount/);
  });

  test('KW-014: sorting preserves the active Bakeware category', async ({ shop }) => {
    await shop.catalog.open();
    await shop.catalog.selectCategory('Bakeware');
    const products = shop.catalog.productLinks;
    await expect(products).toHaveCount(3);
    await shop.catalog.sortBy('Price, low to high');
    await expect(products).toHaveText(['Perforated Baking Sheet', loafTin.name, 'Springform Pan, 20cm']);
  });

  test.describe('Narrow owner dashboard', () => {
    test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });

    test('KW-015: owner inventory fits the mobile viewport without page overflow', async ({ shop }) => {
      await shop.login.signIn(owner);
      const inventory = await shop.header.openInventory();
      await expect(inventory.heading).toBeVisible();
      await expect(inventory.restockButtons.first()).toBeVisible();
      const { viewportWidth, documentWidth } = await inventory.layoutWidths();
      expect(documentWidth, `Document width ${documentWidth}px at a ${viewportWidth}px viewport`).toBeLessThanOrEqual(viewportWidth);
    });
  });

  test('KW-016: cart badge clears when an order empties the cart', async ({ shop }) => {
    await shop.product.open(loafTin.id);
    await shop.product.addToCart();
    const cart = await shop.header.openCart();
    const checkout = await cart.openCheckout();
    await checkout.fillDeliveryDetails(deliveryDetails);
    await checkout.placeOrder();
    await expect(shop.confirmation.heading).toBeVisible();
    const emptyCart = await shop.header.openCart();
    await expect(emptyCart.emptyHeading).toBeVisible();
    await expect(shop.header.cartLink).toHaveText(/^Cart\s*0$/);
  });

  test('KW-017: owner inventory is not available to signed-out visitors or customers', async ({ shop }) => {
    await test.step('signed-out visitor opens /admin directly', async () => {
      await shop.inventory.open();
      await expect(shop.header.signInLink).toBeVisible();
      await expect(shop.inventory.restockButtons).toHaveCount(0);
    });
    await test.step('customer opens /admin directly', async () => {
      await shop.login.signIn(customer);
      await shop.inventory.open();
      await expect(shop.header.adminLink).toHaveCount(0);
      await expect(shop.inventory.restockButtons).toHaveCount(0);
    });
  });

  test('KW-018: review text is shown as plain text and cannot run script', async ({ page, shop }) => {
    const payload = '<img src=x onerror="window.__kwInjected=true">';
    await shop.product.open(kadai.id);
    await shop.product.postReview(payload);
    await expect(shop.product.reviewText(payload)).toBeVisible();
    expect(await page.evaluate(() => (window as { __kwInjected?: boolean }).__kwInjected)).toBeUndefined();
  });
});
