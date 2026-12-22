import { expect, test } from '@playwright/test';
import { kadai, loafTin, tawa } from '../support/test-data';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  blurb: string;
  weight: string;
}

test('GET /api/products returns unique, purchasable catalog records and stock data', async ({ request }) => {
  const response = await request.get('/api/products');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  const body: { products: Product[] } = await response.json();
  expect(Array.isArray(body.products)).toBe(true);
  expect(body.products).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: loafTin.id, name: loafTin.name, category: 'Bakeware', price: loafTin.price }),
    expect.objectContaining({ id: tawa.id, name: tawa.name, stock: 0 }),
  ]));
  const seen = new Set<string>();
  for (const product of body.products) {
    expect(product).toEqual(expect.objectContaining({
      id: expect.stringMatching(/^kw-\d+$/),
      name: expect.stringMatching(/\S/),
      category: expect.stringMatching(/\S/),
      blurb: expect.stringMatching(/\S/),
      weight: expect.stringMatching(/\S/),
      price: expect.any(Number),
      stock: expect.any(Number),
    }));
    expect(seen.has(product.id), `duplicate API SKU ${product.id}`).toBe(false);
    seen.add(product.id);
    expect(Number.isFinite(product.price) && product.price > 0, product.id).toBe(true);
    expect(Number.isInteger(product.stock) && product.stock >= 0, product.id).toBe(true);
  }
});

test('API catalog SKU resolves to the corresponding public product page', async ({ request }) => {
  const catalog = await request.get('/api/products');
  expect(catalog.ok()).toBe(true);
  const { products }: { products: Product[] } = await catalog.json();
  expect(products).toContainEqual(expect.objectContaining(kadai));
  const product = await request.get(`/product/${kadai.id}`);
  expect(product.status()).toBe(200);
  expect(product.headers()['content-type']).toContain('text/html');
});
