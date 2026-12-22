import { expect, type Locator, type Page } from '@playwright/test';
import { CartPage } from './cart.page';
import { InventoryPage } from './inventory.page';
import { OrdersPage } from './orders.page';

export class Header {
  readonly cartLink: Locator;
  readonly adminLink: Locator;
  readonly signInLink: Locator;

  constructor(private readonly page: Page) {
    this.cartLink = page.getByRole('link', { name: /^Cart/ });
    this.adminLink = page.getByRole('link', { name: 'Admin', exact: true });
    this.signInLink = page.getByRole('link', { name: 'Sign in', exact: true });
  }

  async openCart() {
    await this.cartLink.click();
    const cart = new CartPage(this.page);
    await expect(cart.heading).toBeVisible();
    return cart;
  }

  async openInventory() {
    await this.adminLink.click();
    return new InventoryPage(this.page);
  }

  async openOrders() {
    await this.page.getByRole('link', { name: 'Orders', exact: true }).click();
    return new OrdersPage(this.page);
  }

  async signOut() {
    await this.page.getByRole('button', { name: 'Sign out', exact: true }).click();
  }
}
