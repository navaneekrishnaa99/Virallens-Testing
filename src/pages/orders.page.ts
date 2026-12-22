import type { Locator, Page } from '@playwright/test';

export class OrdersPage {
  readonly heading: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Your orders', exact: true });
  }

  async openOrder(reference: string) {
    await this.page.getByRole('link', { name: reference, exact: true }).click();
  }
}

export class OrderConfirmationPage {
  readonly heading: Locator;
  readonly paidLabel: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: /Order placed/i });
    this.paidLabel = page.getByText('Paid', { exact: true });
  }

  itemRow(productName: string) {
    return this.page.getByRole('row').filter({ hasText: productName });
  }
}
