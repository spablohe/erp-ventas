const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const $ = (s) => document.querySelector(s);

function linea() {
  return {
    descripcion: $('#descripcion').value.trim(),
    cantidad: Number($('#cantidad').value),
    precioUnitario: Number($('#precio').value),
    descuento: Number($('#descuento').value),
  };
}

function recalcular() {
  const l = linea();
  const importe = Math.round(l.cantidad * l.precioUnitario * (100 - l.descuento)) / 100;
  $('#importe').textContent = euros.format(importe);
  $('#total').textContent = euros.format(Math.round(importe * 121) / 100);
}

function mostrar(texto, tipo) {
  $('#mensaje').className = 'aviso ' + tipo;
  $('#mensaje').textContent = texto;
}

$('#form-pedido').addEventListener('input', recalcular);

$('#form-pedido').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pedido = { clienteRazonSocial: $('#cliente').value.trim(), comercialId: Number($('#comercial').value), lineas: [linea()] };
  const resp = await fetch('/api/pedidos', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido),
  });
  const datos = await resp.json();
  if (resp.ok) mostrar(`Pedido ${datos.numero} creado. Total: ${euros.format(datos.total)}`, 'ok');
  else mostrar(datos.errores ? datos.errores.join(' · ') : datos.message || 'No se ha podido guardar el pedido', 'error');
});

recalcular();
