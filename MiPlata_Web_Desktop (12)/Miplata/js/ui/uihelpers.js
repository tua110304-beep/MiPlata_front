/**
 * UI HELPERS — Funciones utilitarias globales
 */

function formatearCOP(n) {
  return Number(n).toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function labelTipo(tipo) {
  return { ahorros: 'Ahorros', corriente: 'Corriente', credito: 'Crédito' }[tipo] || tipo;
}

function formatearFecha(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('es-CO', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function mostrarAlerta(el, tipo, msg) {
  if (!el) return;
  el.className = 'alert alert-' + tipo + ' show';
  el.textContent = msg;
}

function ocultarAlerta(el) {
  if (el) { el.className = 'alert'; el.textContent = ''; }
}

function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screen = document.getElementById('screen-' + name);
  if (screen) screen.classList.add('active');
}

function showModal(name) {
  document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
  document.getElementById('modal-overlay').classList.add('active');
  const modal = document.getElementById('modal-' + name);
  if (modal) modal.style.display = '';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
  document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
}

function closeModalOnOverlay(e) {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
}

function movimientoHTML(m) {
  const isIn    = [TipoMovimiento.CONSIGNACION, TipoMovimiento.TRANSFERENCIA_ENTRADA, TipoMovimiento.PAGO_TARJETA].includes(m.tipo);
  const isTrans = m.tipo.includes('TRANSFERENCIA');
  const cls     = isTrans ? 'transfer' : (isIn ? 'in' : 'out');
  const icons   = { CONSIGNACION:'💰', RETIRO:'💸', TRANSFERENCIA_SALIDA:'➡️', TRANSFERENCIA_ENTRADA:'⬅️', COMPRA:'🛒', PAGO_TARJETA:'💳' };
  const labels  = { CONSIGNACION:'Consignación', RETIRO:'Retiro', TRANSFERENCIA_SALIDA:'Transf. enviada', TRANSFERENCIA_ENTRADA:'Transf. recibida', COMPRA:'Compra con tarjeta', PAGO_TARJETA:'Pago tarjeta' };
  const sign = isIn ? '+' : '-';
  return `<div class="movement-item">
    <div class="movement-dot ${cls}">${icons[m.tipo] || '💱'}</div>
    <div class="movement-info">
      <div class="movement-type">${labels[m.tipo] || m.tipo}</div>
      <div class="movement-date">${m.fechaHora ? formatearFecha(m.fechaHora) : ''}</div>
      ${m.descripcion ? `<div class="movement-desc">${m.descripcion}</div>` : ''}
    </div>
    <div class="movement-amount ${isIn ? 'in':'out'}">${sign}$${formatearCOP(m.valor)}</div>
  </div>`;
}

// Variable global de cuenta activa
var _currentCuenta = 'ahorros';
