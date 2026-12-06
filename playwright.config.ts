import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'webkit-iphone-se',
      use: {
        ...devices['iPhone SE'],
        browserName: 'webkit',
      },
    },
    {
      name: 'webkit-iphone-15',
      use: {
        ...devices['iPhone 14'],
        viewport: { width: 393, height: 852 },
        browserName: 'webkit',
      },
    },
    {
      name: 'chromium-mobile',
      use: {
        ...devices['iPhone 14'],
        browserName: 'chromium',
      },
    },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
