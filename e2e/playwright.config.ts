import { defineConfig, devices } from '@playwright/test';

// La URL se puede cambiar sin tocar el código: BASE_URL=http://... npx playwright test
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:8081';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,          // en CI, un reintento para detectar pruebas inestables
  reporter: [
    ['list'],                                // salida por consola
    ['html', { outputFolder: '../informes/playwright/html', open: 'never' }],
    ['junit', { outputFile: '../informes/playwright/junit.xml' }],
  ],
  use: {
    baseURL: BASE_URL,
    locale: 'es-ES',
    trace: 'retain-on-failure',              // traza completa solo de las pruebas que fallan
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'api', testMatch: /.*\.api\.spec\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /.*\.api\.spec\.ts/ },
  ],
});
