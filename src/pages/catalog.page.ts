import { expect, type Locator, type Page } from '@playwright/test';

export class CatalogPage {
  readonly productLinks: Locator;
  readonly nextButton: Locator;
  private readonly productCards: Locator;

  constructor(private readonly page: Page) {
    this.productCards = page.locator('article');
    this.productLinks = this.productCards.getByRole('link');
    this.nextButton = page.getByRole('button', { name: 'Next', exact: true });
  }

  async open() {
    await this.page.goto('/');
    await expect(this.productLinks.first()).toBeVisible();
  }

  productLink(name: string) {
    return this.productCards.getByRole('link', { name, exact: true });
  }

  pageIndicator(number: number) {
    return this.page.getByText(new RegExp(`^Page ${number} of \\d+$`));
  }

  async selectCategory(label: string) {
    await this.page.getByLabel('Category', { exact: true }).selectOption({ label });
  }

  async sortBy(label: string) {
    await this.page.getByLabel('Sort by', { exact: true }).selectOption({ label });
  }

  async searchFor(text: string) {
    await this.page.getByRole('textbox', { name: 'Search', exact: true }).pressSequentially(text);
  }

  async productSkus() {
    return this.productLinks.evaluateAll(links =>
      links.map(link => link.getAttribute('href')?.split('/').at(-1) ?? ''),
    );
  }
}
