import { expect } from '@playwright/test';
import { deliveryDetails, loafTin, orderCustomer, owner } from '../support/test-data';
import { test } from '../support/ui-fixtures';

test('customer places a practice order and can reopen it from order history', async ({ page, shop }) => {
  await shop.login.signIn(orderCustomer);
  await shop.product.open(loafTin.id);
  await shop.product.addToCart();
  const cart = await shop.header.openCart();
  const checkout = await cart.openCheckout();
  await checkout.fillDeliveryDetails({ ...deliveryDetails, email: orderCustomer.email });
  await checkout.placeOrder();
  await expect(shop.confirmation.heading).toBeVisible();
  await expect(page).toHaveURL(/\/order\/KW\d+$/);
  const orderPath = new URL(page.url()).pathname;
  const reference = orderPath.slice(orderPath.lastIndexOf('/') + 1);
  expect(reference).toBeTruthy();
  await expect(shop.confirmation.itemRow(loafTin.name)).toBeVisible();

  const orders = await shop.header.openOrders();
  await expect(orders.heading).toBeVisible();
  await orders.openOrder(reference);
  await expect(page).toHaveURL(url => url.pathname === orderPath);
});

test('owner inventory matches the public product API for seeded items', async ({ shop, request }) => {
  const response = await request.get('/api/products');
  expect(response.ok()).toBe(true);
  const { products }: { products: { id: string; name: string; stock: number }[] } = await response.json();
  await shop.login.signIn(owner);
  const inventory = await shop.header.openInventory();
  await expect(inventory.heading).toBeVisible();
  await expect(inventory.productRows).toHaveCount(products.length);
  for (const product of products) {
    await expect(inventory.stockFor(product.id), product.name).toHaveText(String(product.stock));
  }
});

test('an unavailable product URL gives the shopper a path back to the catalog', async ({ shop }) => {
  await shop.product.open('sku-that-does-not-exist');
  await expect(shop.product.notFoundHeading).toBeVisible();
  await expect(shop.product.backToShopLink).toBeVisible();
});
