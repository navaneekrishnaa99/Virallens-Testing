import { expect, type Locator, type Page } from '@playwright/test';
import { CheckoutPage } from './checkout.page';

export class CartPage {
  readonly heading: Locator;
  readonly emptyHeading: Locator;
  readonly content: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: /Your cart/i });
    this.emptyHeading = page.getByRole('heading', { name: 'Your cart is empty' });
    this.content = page.getByRole('main');
  }

  itemRow(productName: string) {
    return this.page.getByRole('row').filter({ hasText: productName });
  }

  lineTotal(productName: string) {
    return this.itemRow(productName).getByRole('cell').nth(2);
  }

  quantityFor(productName: string) {
    return this.page.getByRole('textbox', { name: `Quantity for ${productName}` });
  }

  discountFor(code: string) {
    return this.page.getByText(`Discount (${code})`, { exact: true });
  }

  async removeItem(productName: string) {
    await this.itemRow(productName).getByRole('button', { name: 'Remove', exact: true }).click();
  }

  async applyPromo(code: string) {
    await this.page.getByRole('textbox', { name: 'Promo code', exact: true }).fill(code);
    await this.page.getByRole('button', { name: 'Apply code', exact: true }).click();
  }

  async openCheckout() {
    await this.page.getByRole('button', { name: 'Go to checkout', exact: true }).click();
    const checkout = new CheckoutPage(this.page);
    await expect(checkout.heading).toBeVisible();
    return checkout;
  }
}
