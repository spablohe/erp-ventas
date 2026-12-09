const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const cuerpo = document.querySelector('#pedidos');
const filtro = document.querySelector('#filtro-estado');

async function cargar() {
  const estado = filtro.value;
  const resp = await fetch('/api/pedidos' + (estado ? '?estado=' + estado : ''));
  const pedidos = await resp.json();
  cuerpo.innerHTML = '';
  for (const p of pedidos.slice(0, 50)) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${p.numero}</td><td>${p.fecha}</td><td></td>
      <td><span class="estado ${p.estado}">${p.estado}</span></td><td class="importe">${euros.format(p.total)}</td>`;
    tr.children[2].textContent = p.clienteRazonSocial;
    cuerpo.append(tr);
  }
  document.querySelector('#resumen').textContent =
    `${pedidos.length} pedidos` + (pedidos.length > 50 ? ' (se muestran los 50 más recientes)' : '');
}

filtro.addEventListener('change', cargar);
cargar();
