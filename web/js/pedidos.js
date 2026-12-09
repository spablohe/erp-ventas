const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const cuerpo = document.querySelector('#pedidos');
const filtro = document.querySelector('#filtro-estado');

async function cargar() {
  const estado = filtro.value;
  // Solo se piden los 50 que se muestran: descargar todos bloqueaba el navegador con miles de pedidos.
  const resp = await fetch('/api/pedidos?limite=50' + (estado ? '&estado=' + estado : ''));
  const pedidos = await resp.json();
  const total = Number(resp.headers.get('X-Total-Count'));
  cuerpo.innerHTML = '';
  for (const p of pedidos) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${p.numero}</td><td>${p.fecha}</td><td></td>
      <td><span class="estado ${p.estado}">${p.estado}</span></td><td class="importe">${euros.format(p.total)}</td>`;
    tr.children[2].textContent = p.clienteRazonSocial;
    cuerpo.append(tr);
  }
  document.querySelector('#resumen').textContent =
    `${total} pedidos` + (total > pedidos.length ? ' (se muestran los 50 más recientes)' : '');
}

filtro.addEventListener('change', cargar);
cargar();
