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
  // Se redondea una sola vez, al final, igual que la API (antes se redondeaba
  // el importe de la línea y luego el total, y salía un céntimo menos).
  const centimos = l.cantidad * l.precioUnitario * (100 - l.descuento);   // importe en céntimos
  $('#importe').textContent = euros.format(centimos / 100);
  $('#total').textContent = euros.format(Math.round(centimos * 121 / 100) / 100);
}

function mostrar(texto, tipo) {
  $('#mensaje').className = 'aviso ' + tipo;
  $('#mensaje').textContent = texto;
}

$('#form-pedido').addEventListener('input', recalcular);

$('#form-pedido').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.submitter ?? $('#form-pedido button');
  if (boton.disabled) return;
  boton.disabled = true;                       // evita un segundo envío con doble clic
  try {
    const pedido = { clienteRazonSocial: $('#cliente').value.trim(), comercialId: Number($('#comercial').value), lineas: [linea()] };
    const resp = await fetch('/api/pedidos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido),
    });
    const datos = await resp.json();
    if (resp.ok) mostrar(`Pedido ${datos.numero} creado. Total: ${euros.format(datos.total)}`, 'ok');
    else mostrar(datos.errores ? datos.errores.join(' · ') : datos.message || 'No se ha podido guardar el pedido', 'error');
  } finally {
    boton.disabled = false;
  }
});

recalcular();
