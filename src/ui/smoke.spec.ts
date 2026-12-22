import { expect } from '@playwright/test';
import { customer, loafTin, owner, tawa } from '../support/test-data';
import { test } from '../support/ui-fixtures';

test('customer filters the catalog and opens a product', async ({ shop }) => {
  await shop.catalog.open();
  await shop.catalog.selectCategory('Bakeware');
  await expect(shop.catalog.productLinks).toHaveText([loafTin.name, 'Springform Pan, 20cm', 'Perforated Baking Sheet']);
  await shop.catalog.productLink(loafTin.name).click();
  await expect(shop.product.heading(loafTin.name)).toBeVisible();
  await expect(shop.product.price('₹740')).toBeVisible();
});

test('customer sorts the full catalog by lowest price', async ({ shop }) => {
  await shop.catalog.open();
  await shop.catalog.sortBy('Price, low to high');
  await expect(shop.catalog.productLinks.first()).toHaveText('Wooden Spatula Set of 3');
});

test('customer can sign in and out using the documented role flow', async ({ shop }) => {
  const account = await shop.login.signIn(customer);
  await expect(account.email(customer.email)).toBeVisible();
  await expect(account.role('customer')).toBeVisible();
  await expect(shop.header.adminLink).toHaveCount(0);
  await shop.header.signOut();
  await expect(shop.header.signInLink).toBeVisible();
});

test('shop owner can reach the inventory dashboard and see stock', async ({ shop }) => {
  const account = await shop.login.signIn(owner);
  await expect(account.email(owner.email)).toBeVisible();
  const inventory = await shop.header.openInventory();
  await expect(inventory.heading).toBeVisible();
  await expect(inventory.stockFor(tawa.id)).toHaveText('0');
});

test('unavailable product cannot be added to the cart', async ({ shop }) => {
  await shop.product.open(tawa.id);
  await expect(shop.product.heading(tawa.name)).toBeVisible();
  await expect(shop.product.addToCartButton).toBeDisabled();
});

test('cart keeps an item on refresh and lets the shopper remove it', async ({ page, shop }) => {
  await shop.product.open(loafTin.id);
  await shop.product.addToCart();
  const cart = await shop.header.openCart();
  const quantity = cart.quantityFor(loafTin.name);
  await expect(quantity).toHaveValue('1');
  await page.reload();
  await expect(quantity).toHaveValue('1');
  await cart.removeItem(loafTin.name);
  await expect(cart.emptyHeading).toBeVisible();
});

test('empty checkout shows required-field errors and stays on the form', async ({ page, shop }) => {
  await shop.product.open(loafTin.id);
  await shop.product.addToCart();
  const cart = await shop.header.openCart();
  const checkout = await cart.openCheckout();
  await checkout.placeOrder();
  await expect(checkout.validationMessage('Enter the name for delivery.')).toBeVisible();
  await expect(checkout.validationMessage('Enter a PIN code.')).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
});
