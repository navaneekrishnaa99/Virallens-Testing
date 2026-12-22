import type { Locator, Page } from '@playwright/test';

interface DeliveryDetails {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  pin: string;
  paymentMethod: string;
}

export class CheckoutPage {
  readonly heading: Locator;
  readonly summary: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Checkout', exact: true });
    this.summary = page.getByRole('complementary');
  }

  itemRow(productName: string) {
    return this.page.getByRole('row').filter({ hasText: productName });
  }

  validationMessage(text: string) {
    return this.page.getByText(text, { exact: true });
  }

  async fillDeliveryDetails(details: DeliveryDetails) {
    await this.page.getByLabel(/Full name/).fill(details.fullName);
    await this.page.getByLabel('Email', { exact: true }).fill(details.email);
    await this.page.getByLabel('Mobile number', { exact: true }).fill(details.phone);
    await this.page.getByLabel(/Shipping add?ress/i).fill(details.street);
    await this.page.getByLabel('City', { exact: true }).fill(details.city);
    await this.page.getByLabel('PIN code', { exact: true }).fill(details.pin);
    await this.page.getByLabel('Payment method', { exact: true }).selectOption({ label: details.paymentMethod });
  }

  async placeOrder() {
    await this.page.getByRole('button', { name: 'Place order', exact: true }).click();
  }
}
