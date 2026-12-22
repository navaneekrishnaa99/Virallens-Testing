import { expect, test } from '@playwright/test';

const responseBudgetMs = 2_000;

test('site is served over HTTPS with HSTS enabled', async ({ request, baseURL }) => {
  expect(new URL(baseURL!).protocol).toBe('https:');
  const response = await request.get('/');
  expect(response.status()).toBe(200);
  expect(response.headers()['strict-transport-security']).toMatch(/max-age=\d+/);
});

test('public catalog API does not accept writes', async ({ request }) => {
  const response = await request.post('/api/products', { data: { id: 'kw-999', name: 'QA write probe', price: 1, stock: 1 } });
  expect(response.status()).toBe(405);
});

for (const path of ['/', '/api/products']) {
  test(`${path} responds within the ${responseBudgetMs} ms budget`, async ({ request }) => {
    const started = Date.now();
    const response = await request.get(path);
    const elapsed = Date.now() - started;
    expect(response.ok()).toBe(true);
    expect(elapsed, `${path} took ${elapsed} ms`).toBeLessThan(responseBudgetMs);
  });
}
