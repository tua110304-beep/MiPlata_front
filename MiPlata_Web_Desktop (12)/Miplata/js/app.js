/**
 * APP.JS — Controlador principal Mi Plata
 */
const AppController = {
  currentUser: null,

  init() {
    inicializarDatoDemo();
    const session = StorageService.obtenerSesion();
    if (session) {
      const u = StorageService.cargarUsuarios().find(x => x.usuario === session.usuario);
      if (u && !u.bloqueado) {
        this.currentUser = u;
        UIDashboard.cargar(u);
        showScreen('dashboard');
        return;
      }
    }
    showScreen('landing');
  },

  onLoginSuccess(usuario) {
    this.currentUser = usuario;
    StorageService.guardarSesion(usuario.usuario);
    _currentCuenta = 'ahorros';
    UIDashboard.cargar(usuario);
    showScreen('dashboard');
  },

  logout() {
    this.currentUser = null;
    StorageService.cerrarSesion();
    closeModal();
    showScreen('landing');
  },

  openModal(name) {
    closeModal();
    showModal(name);

    if (name === 'saldo') {
      const cuenta = this.currentUser.getCuenta(_currentCuenta);
      document.getElementById('saldo-display-amount').textContent = '$' + formatearCOP(cuenta.saldo);
      document.getElementById('saldo-display-type').textContent   = labelTipo(_currentCuenta);
      let extra = '';
      if (_currentCuenta === 'credito') extra = `Deuda: $${formatearCOP(cuenta.deuda)} | Cupo total: $${formatearCOP(cuenta.cupo)}`;
      else if (_currentCuenta === 'corriente') extra = `Límite sobregiro (20%): $${formatearCOP(cuenta.calcularLimiteSobregiro())}`;
      document.getElementById('saldo-display-extra').textContent  = extra;
    }
    if (name === 'retirar') {
      const cuenta = this.currentUser.getCuenta(_currentCuenta);
      let sub = `Saldo disponible: $${formatearCOP(cuenta.saldo)}`;
      if (_currentCuenta === 'corriente') sub += ` | Límite: $${formatearCOP(cuenta.calcularLimiteSobregiro())}`;
      if (_currentCuenta === 'credito')   sub = `Cupo disponible: $${formatearCOP(cuenta.saldo)}`;
      document.getElementById('retirar-sub').textContent = sub;
      document.getElementById('retirar-interes-info').style.display  = _currentCuenta === 'ahorros'   ? '' : 'none';
      document.getElementById('retirar-sobregiro-info').style.display= _currentCuenta === 'corriente' ? '' : 'none';
      document.getElementById('retirar-credito-info').style.display  = _currentCuenta === 'credito'   ? '' : 'none';
      ocultarAlerta(document.getElementById('retirar-alert'));
    }
    if (name === 'movimientos') {
      const cuenta    = this.currentUser.getCuenta(_currentCuenta);
      const container = document.getElementById('all-movements-list');
      container.innerHTML = (!cuenta || cuenta.movimientos.length === 0)
        ? '<div class="no-movements">No hay movimientos en esta cuenta</div>'
        : cuenta.movimientos.map(m => movimientoHTML(m)).join('');
    }
    if (name === 'transferir') {
      UIDashboard.buildTransferOptions();
      ocultarAlerta(document.getElementById('transferir-alert'));
      document.getElementById('transfer-monto').value = '';
    }
    if (name === 'credito') {
      UIDashboard.actualizarInfoCredito();
      ocultarAlerta(document.getElementById('credito-alert'));
      document.getElementById('cuota-result-display').style.display = 'none';
    }
    if (name === 'profile') {
      UIDashboard.cargarPerfil(this.currentUser);
      UIDashboard.toggleProfileEdit(false);
    }
    if (name === 'consignar') {
      ocultarAlerta(document.getElementById('consignar-alert'));
      document.getElementById('consignar-monto').value = '';
    }
    if (name === 'cambiar-pass') {
      ['chpass-user','chpass-current','chpass-new','chpass-new2'].forEach(id => { document.getElementById(id).value=''; });
      ocultarAlerta(document.getElementById('chpass-alert'));
    }
    if (name === 'add-user') {
      if (!_editingAdminUser) {
        document.getElementById('add-user-title').textContent = '➕ Agregar usuario';
        ['au-id','au-name','au-phone','au-email','au-user','au-pass','au-saldo-ahorros','au-saldo-corriente','au-cupo-credito']
          .forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
      }
      ocultarAlerta(document.getElementById('add-user-alert'));
    }
  }
};

window.onload = () => AppController.init();

function pagarTarjeta() {
  const monto   = parseFloat(document.getElementById('pago-tarjeta-monto').value);
  const alertEl = document.getElementById('credito-alert');
  try {
    const cuenta = AppController.currentUser.getCuenta('credito');
    cuenta.pagar(monto);
    AuthService.persistirUsuario(AppController.currentUser);
    UIDashboard.cargar(AppController.currentUser);
    UIDashboard.actualizarInfoCredito();
    mostrarAlerta(alertEl, 'success', `✅ Pago de $${formatearCOP(monto)} aplicado. Deuda restante: $${formatearCOP(cuenta.deuda)}`);
    document.getElementById('pago-tarjeta-monto').value = '';
  } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
}
