import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly addToCartButton: Locator;
  readonly inclusiveGstNote: Locator;
  readonly careDialog: Locator;
  readonly focusedCareDialogElement: Locator;
  readonly verifiedBuyerLabel: Locator;
  readonly notFoundHeading: Locator;
  readonly backToShopLink: Locator;
  private readonly quantityInput: Locator;

  constructor(private readonly page: Page) {
    this.quantityInput = page.getByLabel('Quantity', { exact: true });
    this.addToCartButton = page.getByRole('button', { name: 'Add to cart', exact: true });
    this.inclusiveGstNote = page.getByText('Inclusive of 18% GST', { exact: true });
    this.careDialog = page.getByRole('dialog', { name: 'Care and sizing' });
    this.focusedCareDialogElement = this.careDialog.locator(':focus');
    this.verifiedBuyerLabel = page.getByText(/Verified buyer/i);
    this.notFoundHeading = page.getByRole('heading', { name: /not find|not found/i });
    this.backToShopLink = page.getByRole('main').getByRole('link', { name: 'Back to the shop', exact: true });
  }

  async open(sku: string) {
    await this.page.goto(`/product/${sku}`);
  }

  heading(name: string) {
    return this.page.getByRole('heading', { name, exact: true });
  }

  price(text: string) {
    return this.page.getByRole('complementary').getByText(text, { exact: true });
  }

  async displayedStock() {
    const text = await this.page.getByText(/^\d+ in stock$/).innerText();
    return Number.parseInt(text, 10);
  }

  async addToCart(quantity = '1') {
    await this.quantityInput.fill(quantity);
    await this.addToCartButton.click();
  }

  async openCareGuideWithKeyboard() {
    await this.page.getByRole('button', { name: 'Care and sizing guide', exact: true }).press('Enter');
  }

  reviewText(text: string) {
    return this.page.getByRole('main').getByText(text, { exact: true });
  }

  async postReview(text: string) {
    await this.page.getByRole('textbox', { name: 'Write a review', exact: true }).fill(text);
    await this.page.getByRole('button', { name: 'Post review', exact: true }).click();
  }
}
