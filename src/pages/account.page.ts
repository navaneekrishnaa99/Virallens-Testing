import { expect, type Locator, type Page } from '@playwright/test';

export class AccountPage {
  readonly heading: Locator;
  private readonly content: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: 'Account', exact: true });
    this.content = page.getByRole('main');
  }

  email(address: string) {
    return this.content.getByText(address, { exact: true });
  }

  role(name: string) {
    return this.content.getByText(name, { exact: true });
  }
}

export class LoginPage {
  constructor(private readonly page: Page) {}

  async signIn({ email, password }: { email: string; password: string }) {
    await this.page.goto('/login');
    await this.page.getByLabel('Email', { exact: true }).fill(email);
    await this.page.getByLabel('Password', { exact: true }).fill(password);
    await this.page.getByRole('button', { name: 'Sign in', exact: true }).click();
    const account = new AccountPage(this.page);
    await expect(account.heading).toBeVisible();
    return account;
  }
}
