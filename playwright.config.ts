import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './src',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.KETTLEWORKS_URL ?? 'https://interview-qa-task.vercel.app',
    headless: false,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'api', testMatch: '**/api/*.spec.ts' },
    { name: 'chromium', testMatch: '**/ui/*.spec.ts', use: devices['Desktop Chrome'] },
    { name: 'firefox', testMatch: '**/ui/smoke.spec.ts', use: devices['Desktop Firefox'] },
    { name: 'webkit', testMatch: '**/ui/smoke.spec.ts', use: devices['Desktop Safari'] },
    { name: 'mobile', testMatch: '**/ui/smoke.spec.ts', use: devices['iPhone SE'] },
  ],
});
