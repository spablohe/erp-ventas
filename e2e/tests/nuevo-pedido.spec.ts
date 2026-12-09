import { test, expect } from '@playwright/test';

test.describe('Pantalla «Nuevo pedido»', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pedido-nuevo.html');
  });

  test('calcula el total con IVA mientras se escribe', async ({ page }) => {
    await page.getByLabel('Cantidad').fill('3');
    await page.getByLabel('Precio').fill('19.99');
    await page.getByLabel('Descuento (%)').fill('15');
    await expect(page.locator('#total')).toHaveText('61,68 €');   // 3 × 19,99 × 0,85 × 1,21
  });

  test('guarda el pedido y muestra su número', async ({ page }) => {
    await page.getByLabel('Cliente').fill('Bodegas Arlanza');
    await page.getByRole('button', { name: 'Guardar pedido' }).click();
    await expect(page.getByRole('status')).toContainText(/Pedido P-\d{4}-\d{4} creado/);
  });

  test('muestra el error de validación que devuelve la API', async ({ page }) => {
    await page.getByLabel('Cliente').fill('Bodegas Arlanza');
    await page.getByLabel('Descuento (%)').fill('150');
    await page.getByRole('button', { name: 'Guardar pedido' }).click();
    await expect(page.getByRole('status')).toContainText('descuento');
  });

  test('un doble clic en «Guardar» crea un único pedido', async ({ page }) => {
    const creados: number[] = [];
    page.on('response', (r) => {
      if (r.url().endsWith('/api/pedidos') && r.request().method() === 'POST') creados.push(r.status());
    });
    await page.getByLabel('Cliente').fill('Óptica Esgueva');
    await page.getByRole('button', { name: 'Guardar pedido' }).dblclick();
    await expect(page.getByRole('status')).toContainText('creado');
    await page.waitForTimeout(1000);                       // da tiempo a una posible segunda petición
    expect(creados, 'peticiones POST enviadas').toHaveLength(1);
  });
});
