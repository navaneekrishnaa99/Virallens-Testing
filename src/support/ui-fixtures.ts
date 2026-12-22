import { test as base, type Page } from '@playwright/test';
import { LoginPage } from '../pages/account.page';
import { CatalogPage } from '../pages/catalog.page';
import { Header } from '../pages/header.component';
import { OrderConfirmationPage } from '../pages/orders.page';
import { ProductPage } from '../pages/product.page';

function createShop(page: Page) {
  return {
    login: new LoginPage(page),
    catalog: new CatalogPage(page),
    header: new Header(page),
    confirmation: new OrderConfirmationPage(page),
    product: new ProductPage(page),
  };
}

export const test = base.extend<{ shop: ReturnType<typeof createShop> }>({
  shop: async ({ page }, use) => {
    await use(createShop(page));
  },
});
