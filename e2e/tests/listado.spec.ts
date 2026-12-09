import { test, expect } from '@playwright/test';

test('el filtro por estado muestra solo pedidos de ese estado', async ({ page }) => {
  await page.goto('/');
  const estados = page.locator('#pedidos .estado');
  await expect(estados.first()).toBeVisible();
  await page.getByLabel('Estado').selectOption('CONFIRMADO');
  // Aserción con reintento automático: espera a que la tabla se vuelva a pintar.
  // Leer las filas justo después de elegir el filtro daría una prueba inestable.
  await expect(estados.filter({ hasNotText: 'CONFIRMADO' })).toHaveCount(0);
  await expect(estados.first()).toHaveText('CONFIRMADO');
});
