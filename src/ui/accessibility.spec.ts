import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { loafTin } from '../support/test-data';
import { test, type Shop } from '../support/ui-fixtures';

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const pagesToScan: { name: string; open: (page: Page, shop: Shop) => Promise<unknown> }[] = [
  { name: 'catalog', open: (_page, shop) => shop.catalog.open() },
  { name: 'product', open: (_page, shop) => shop.product.open(loafTin.id) },
  { name: 'login', open: page => page.goto('/login') },
  {
    name: 'checkout',
    open: async (_page, shop) => {
      await shop.product.open(loafTin.id);
      await shop.product.addToCart();
      const cart = await shop.header.openCart();
      await cart.openCheckout();
    },
  },
];

for (const { name, open } of pagesToScan) {
  test(`${name} page has no serious or critical WCAG A/AA violations`, async ({ page, shop }, testInfo) => {
    await open(page, shop);
    await expect(page.getByRole('main')).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
    await testInfo.attach(`axe-${name}.json`, {
      body: JSON.stringify(results.violations, null, 2),
      contentType: 'application/json',
    });
    const blocking = results.violations
      .filter(violation => violation.impact === 'serious' || violation.impact === 'critical')
      .map(({ id, impact, help, nodes }) => `${impact} ${id}: ${help} (${nodes.length} element(s))`);
    expect(blocking).toEqual([]);
  });
}
