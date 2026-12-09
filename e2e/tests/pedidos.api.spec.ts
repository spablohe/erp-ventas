import { test, expect } from '@playwright/test';

const pedidoValido = {
  clienteRazonSocial: 'Talleres Duero',
  comercialId: 1,
  lineas: [{ descripcion: 'Disco duro SSD 1 TB', cantidad: 5, precioUnitario: 100, descuento: 10 }],
};

test.describe('API de pedidos', () => {
  test('con «limite» devuelve solo los más recientes y el total en X-Total-Count', async ({ request }) => {
    await request.post('/api/pedidos', { data: pedidoValido });
    await request.post('/api/pedidos', { data: pedidoValido });
    const resp = await request.get('/api/pedidos?limite=1');
    expect(resp.status()).toBe(200);
    const pedidos = await resp.json();
    expect(pedidos).toHaveLength(1);
    expect(Number(resp.headers()['x-total-count'])).toBeGreaterThanOrEqual(2);
    expect((await request.get('/api/pedidos?limite=0')).status()).toBe(400);
  });

  test('crea un pedido en BORRADOR con el total con IVA', async ({ request }) => {
    const resp = await request.post('/api/pedidos', { data: pedidoValido });
    expect(resp.status()).toBe(201);
    const pedido = await resp.json();
    expect(pedido.estado).toBe('BORRADOR');
    expect(pedido.numero).toMatch(/^P-\d{4}-\d{4}$/);
    expect(pedido.total).toBe(544.5);                 // 5 × 100 × 0,90 × 1,21
  });

  test('rechaza un descuento mayor que 100 con un 400', async ({ request }) => {
    const datos = structuredClone(pedidoValido);
    datos.lineas[0].descuento = 150;
    const resp = await request.post('/api/pedidos', { data: datos });
    expect(resp.status()).toBe(400);
    expect((await resp.json()).errores.join()).toContain('descuento');
  });

  test('rechaza una razón social de más de 100 caracteres con un 400', async ({ request }) => {
    const resp = await request.post('/api/pedidos', {
      data: { ...pedidoValido, clienteRazonSocial: 'A'.repeat(101) },
    });
    expect(resp.status()).toBe(400);
  });

  test('no permite servir un pedido que está en BORRADOR', async ({ request }) => {
    const { id } = await (await request.post('/api/pedidos', { data: pedidoValido })).json();
    const resp = await request.post(`/api/pedidos/${id}/servir`);
    expect(resp.status()).toBe(409);
  });

  test('recorre el ciclo BORRADOR → CONFIRMADO → SERVIDO', async ({ request }) => {
    const { id } = await (await request.post('/api/pedidos', { data: pedidoValido })).json();
    expect((await (await request.post(`/api/pedidos/${id}/confirmar`)).json()).estado).toBe('CONFIRMADO');
    expect((await (await request.post(`/api/pedidos/${id}/servir`)).json()).estado).toBe('SERVIDO');
  });
});
