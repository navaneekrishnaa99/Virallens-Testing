import type { Locator, Page } from '@playwright/test';

export class InventoryPage {
  readonly heading: Locator;
  readonly productRows: Locator;
  readonly restockButtons: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Shop tools' });
    this.productRows = page.getByRole('table').getByRole('row').filter({ has: page.getByRole('cell') });
    this.restockButtons = page.getByRole('button', { name: 'Restock', exact: true });
  }

  async open() {
    await this.page.goto('/admin', { waitUntil: 'networkidle' });
  }

  private productRow(sku: string) {
    return this.productRows.filter({ hasText: sku });
  }

  stockFor(sku: string) {
    return this.productRow(sku).getByRole('cell').nth(3);
  }

  async restock(sku: string) {
    await this.productRow(sku).getByRole('button', { name: 'Restock', exact: true }).click();
  }

  async layoutWidths() {
    return this.page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
  }
}
