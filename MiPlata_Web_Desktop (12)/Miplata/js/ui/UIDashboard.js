/**
 * UI DASHBOARD — Panel principal web desktop
 */

let _editingAdminUser = null;

const UIDashboard = {

  cargar(usuario) {
    const ini = usuario.nombreCompleto.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase();
    document.getElementById('sidebar-user-name').textContent  = usuario.nombreCompleto;
    document.getElementById('sidebar-user-init').textContent  = ini;
    document.getElementById('topbar-title').textContent       = 'Panel de Transacciones';
    this.renderSidebarCuentas(usuario);
    this.actualizarBalanceHero(usuario);
    this.renderMovimientosRecientes(usuario);
    this.updateSidebarActiveNav('dashboard');
  },

  renderSidebarCuentas(usuario) {
    const cuentas = [
      { tipo:'ahorros',   icon:'💰', label:'Cta. Ahorros' },
      { tipo:'corriente', icon:'🏦', label:'Cta. Corriente' },
      { tipo:'credito',   icon:'💳', label:'Tarjeta Crédito' }
    ];
    const container = document.getElementById('sidebar-cuentas');
    container.innerHTML = '';
    cuentas.forEach(c => {
      const cuenta = usuario.getCuenta(c.tipo);
      const saldo  = cuenta ? cuenta.saldo : 0;
      const num    = cuenta ? cuenta.numeroCuenta : '';
      const div    = document.createElement('div');
      div.className = 'sidebar-account' + (c.tipo === _currentCuenta ? ' active' : '');
      div.onclick   = () => { _currentCuenta = c.tipo; UIDashboard.cargar(AppController.currentUser); };
      div.innerHTML = `
        <div class="sidebar-account-top">
          <div class="sidebar-account-icon icon-${c.tipo}">${c.icon}</div>
          <span class="sidebar-account-name">${c.label}</span>
        </div>
        <div class="sidebar-account-saldo">$${formatearCOP(saldo)}</div>
        <div class="sidebar-account-num">${num}</div>`;
      container.appendChild(div);
    });
  },

  actualizarBalanceHero(usuario) {
    const cuenta = usuario.getCuenta(_currentCuenta);
    if (!cuenta) return;

    document.getElementById('hero-amount').textContent = '$' + formatearCOP(cuenta.saldo);
    document.getElementById('hero-type').textContent   = labelTipo(_currentCuenta);
    document.getElementById('hero-num').textContent    = cuenta.numeroCuenta;

    const badgesEl = document.getElementById('hero-badges');
    badgesEl.innerHTML = '';

    if (_currentCuenta === 'ahorros') {
      badgesEl.innerHTML = `<span class="balance-badge green">✅ Tasa interés: 1.5% mensual</span>`;
    } else if (_currentCuenta === 'corriente') {
      const limite = cuenta.calcularLimiteSobregiro();
      badgesEl.innerHTML = `<span class="balance-badge yellow">⚡ Sobregiro 20%: $${formatearCOP(limite)}</span>`;
    } else if (_currentCuenta === 'credito') {
      badgesEl.innerHTML = `
        <span class="balance-badge yellow">Cupo total: $${formatearCOP(cuenta.cupo)}</span>
        <span class="balance-badge red">Deuda: $${formatearCOP(cuenta.deuda)}</span>`;
    }

    // Botón tarjeta crédito
    document.getElementById('btn-credito').style.display = _currentCuenta === 'credito' ? '' : 'none';
  },

  renderMovimientosRecientes(usuario) {
    const cuenta    = usuario.getCuenta(_currentCuenta);
    const container = document.getElementById('recent-movements');
    if (!cuenta || cuenta.movimientos.length === 0) {
      container.innerHTML = '<div class="no-movements">No hay movimientos en esta cuenta</div>';
      return;
    }
    container.innerHTML = cuenta.movimientos.slice(0, 8).map(m => movimientoHTML(m)).join('');
  },

  updateSidebarActiveNav(active) {
    document.querySelectorAll('.sidebar-nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.nav === active);
    });
  },

  // ===== TRANSACCIONES =====
  doConsignar() {
    const monto   = parseFloat(document.getElementById('consignar-monto').value);
    const alertEl = document.getElementById('consignar-alert');
    try {
      const cuenta = AppController.currentUser.getCuenta(_currentCuenta);
      cuenta.consignar(monto);
      AuthService.persistirUsuario(AppController.currentUser);
      UIDashboard.cargar(AppController.currentUser);
      mostrarAlerta(alertEl, 'success', `✅ Consignación exitosa. Nuevo saldo: $${formatearCOP(cuenta.saldo)}`);
      document.getElementById('consignar-monto').value = '';
    } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
  },

  doRetirar() {
    const monto   = parseFloat(document.getElementById('retirar-monto').value);
    const alertEl = document.getElementById('retirar-alert');
    try {
      const cuenta = AppController.currentUser.getCuenta(_currentCuenta);
      cuenta.retirar(monto);
      AuthService.persistirUsuario(AppController.currentUser);
      UIDashboard.cargar(AppController.currentUser);
      mostrarAlerta(alertEl, 'success', `✅ Retiro exitoso. Nuevo saldo: $${formatearCOP(cuenta.saldo)}`);
      document.getElementById('retirar-monto').value = '';
    } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
  },

  doTransferir() {
    const alertEl  = document.getElementById('transferir-alert');
    const monto    = parseFloat(document.getElementById('transfer-monto').value);
    const destTipo = document.getElementById('transfer-dest-tipo').value;
    const destUser = document.getElementById('transfer-dest-user').value;
    const modoActual = document.getElementById('transfer-modo-actual')
                     ? document.getElementById('transfer-modo-actual').value : 'propio';
    try {
      if (isNaN(monto) || monto <= 0) throw new Error('Ingresa un monto válido mayor a cero.');

      // Validar: cuenta de crédito NO puede ser ORIGEN de transferencia
      if (_currentCuenta === 'credito') {
        throw new Error('La tarjeta de crédito no puede hacer transferencias directas. Usa "Avance en efectivo" en el panel de Tarjeta Crédito.');
      }

      const cuentaOrigen = AppController.currentUser.getCuenta(_currentCuenta);

      if (modoActual === 'propio') {
        if (!destTipo) throw new Error('Selecciona la cuenta destino.');
        if (destTipo === _currentCuenta) throw new Error('No puedes transferir al mismo tipo de cuenta.');

        // Caso especial: transferir a tarjeta de crédito = PAGAR DEUDA
        if (destTipo === 'credito') {
          const tarjeta = AppController.currentUser.getCuenta('credito');
          if (!tarjeta) throw new Error('No tienes tarjeta de crédito.');
          if (tarjeta.deuda === 0) throw new Error('No tienes deuda pendiente en tu tarjeta de crédito.');
          if (monto > cuentaOrigen.saldo) throw new Error(`Saldo insuficiente en tu cuenta. Saldo: $${formatearCOP(cuentaOrigen.saldo)}`);
          const montoReal = Math.min(monto, tarjeta.deuda);
          // Descontar de cuenta origen usando _saldo (funciona en Ahorros y Corriente)
          cuentaOrigen._saldo -= montoReal;
          cuentaOrigen.registrarMovimiento(
            new Movimiento(TipoMovimiento.TRANSFERENCIA_SALIDA, montoReal, cuentaOrigen.saldo,
              'Pago de deuda Tarjeta Crédito — $' + formatearCOP(montoReal))
          );
          // Abonar a tarjeta usando recibirPago (usa #deuda correctamente)
          tarjeta.recibirPago(montoReal, _currentCuenta);
          AuthService.persistirUsuario(AppController.currentUser);
          mostrarAlerta(alertEl, 'success',
            `✅ Pago de $${formatearCOP(montoReal)} aplicado a tu tarjeta. Deuda restante: $${formatearCOP(tarjeta.deuda)}`);
        } else {
          // Transferencia normal entre cuentas propias
          cuentaOrigen.transferir(AppController.currentUser.getCuenta(destTipo), monto);
          AuthService.persistirUsuario(AppController.currentUser);
          mostrarAlerta(alertEl, 'success', `✅ $${formatearCOP(monto)} transferidos a tu cuenta ${labelTipo(destTipo)}`);
        }
      } else {
        // Transferencia a otro usuario
        if (!destUser) throw new Error('Selecciona un usuario destinatario.');
        const usuarios  = StorageService.cargarUsuarios();
        const uDest     = usuarios.find(u => u.usuario === destUser);
        if (!uDest) throw new Error('Usuario destinatario no encontrado.');
        const cuentaDest = uDest.getCuentas().find(c => c.tipo !== 'credito');
        if (!cuentaDest) throw new Error('El destinatario no tiene cuentas disponibles.');
        cuentaOrigen.transferir(cuentaDest, monto);
        const myIdx = usuarios.findIndex(u => u.usuario === AppController.currentUser.usuario);
        usuarios[myIdx] = AppController.currentUser;
        StorageService.guardarUsuarios(usuarios);
        mostrarAlerta(alertEl, 'success', `✅ $${formatearCOP(monto)} transferidos a ${uDest.nombreCompleto}`);
      }
      UIDashboard.cargar(AppController.currentUser);
      document.getElementById('transfer-monto').value = '';
    } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
  },

  doCompraCredito() {
    const monto   = parseFloat(document.getElementById('compra-monto').value);
    const cuotas  = parseInt(document.getElementById('compra-cuotas').value);
    const alertEl = document.getElementById('credito-alert');
    try {
      const cuenta = AppController.currentUser.getCuenta('credito');
      const result = cuenta.comprar(monto, cuotas);
      AuthService.persistirUsuario(AppController.currentUser);
      UIDashboard.cargar(AppController.currentUser);
      UIDashboard.actualizarInfoCredito();
      mostrarAlerta(alertEl, 'success',
        `✅ Compra aprobada. Cuota: $${formatearCOP(result.cuotaMensual)}/mes × ${cuotas} = $${formatearCOP(result.totalPagar)}`);
      document.getElementById('compra-monto').value  = '';
      document.getElementById('compra-cuotas').value = '';
      document.getElementById('cuota-result-display').style.display = 'none';
    } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
  },

  calcCuota() {
    const monto  = parseFloat(document.getElementById('compra-monto').value);
    const cuotas = parseInt(document.getElementById('compra-cuotas').value);
    const div    = document.getElementById('cuota-result-display');
    if (!monto || !cuotas || monto <= 0 || cuotas <= 0) { div.style.display = 'none'; return; }
    const cuenta = AppController.currentUser ? AppController.currentUser.getCuenta('credito') : null;
    if (!cuenta) return;
    const cuotaMensual = cuenta.calcularCuotaMensual(monto, cuotas);
    const tasa         = cuenta.calcularTasa(cuotas);
    document.getElementById('cuota-mensual-val').textContent = '$' + formatearCOP(cuotaMensual);
    document.getElementById('cuota-tasa').textContent        = (tasa * 100).toFixed(1) + '%';
    document.getElementById('cuota-total-val').textContent   = '$' + formatearCOP(cuotaMensual * cuotas);
    div.style.display = '';
  },

  actualizarInfoCredito() {
    const cuenta = AppController.currentUser.getCuenta('credito');
    if (!cuenta) return;
    document.getElementById('cupo-disponible').textContent = '$' + formatearCOP(cuenta.saldo);
    document.getElementById('cupo-total').textContent      = '$' + formatearCOP(cuenta.cupo);
    document.getElementById('deuda-actual').textContent    = '$' + formatearCOP(cuenta.deuda);
  },

  buildTransferOptions() {
    const destTipoSel = document.getElementById('transfer-dest-tipo');
    const destUserSel = document.getElementById('transfer-dest-user');
    destTipoSel.innerHTML = '<option value="">-- Selecciona cuenta --</option>';
    ['ahorros','corriente','credito'].forEach(t => {
      if (t !== _currentCuenta) {
        const opt = document.createElement('option');
        opt.value = t;
        const c = AppController.currentUser.getCuenta(t);
        opt.textContent = `${labelTipo(t)} — Saldo: $${formatearCOP(c ? c.saldo : 0)}`;
        destTipoSel.appendChild(opt);
      }
    });
    const usuarios = StorageService.cargarUsuarios().filter(u => u.usuario !== AppController.currentUser.usuario);
    destUserSel.innerHTML = '<option value="">-- Seleccionar usuario --</option>';
    usuarios.forEach(u => {
      const opt = document.createElement('option');
      opt.value = u.usuario;
      opt.textContent = `${u.nombreCompleto} (@${u.usuario})`;
      destUserSel.appendChild(opt);
    });
    UIDashboard.setTransferMode('propio');
  },

  setTransferMode(modo) {
    const grupoPropio = document.getElementById('transfer-grupo-propio');
    const grupoOtro   = document.getElementById('transfer-grupo-otro');
    const tabPropio   = document.getElementById('transfer-tab-propio');
    const tabOtro     = document.getElementById('transfer-tab-otro');
    const modoInput   = document.getElementById('transfer-modo-actual');
    if (modo === 'propio') {
      grupoPropio.style.display = ''; grupoOtro.style.display = 'none';
      tabPropio.classList.add('active'); tabOtro.classList.remove('active');
      if (modoInput) modoInput.value = 'propio';
    } else {
      grupoPropio.style.display = 'none'; grupoOtro.style.display = '';
      tabPropio.classList.remove('active'); tabOtro.classList.add('active');
      if (modoInput) modoInput.value = 'otro';
    }
  },

  // ===== PERFIL =====
  cargarPerfil(usuario) {
    const ini = usuario.nombreCompleto.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase();
    document.getElementById('profile-avatar-modal').textContent = ini;
    document.getElementById('profile-name-modal').textContent   = usuario.nombreCompleto;
    document.getElementById('profile-user-modal').textContent   = '@' + usuario.usuario;
    document.getElementById('pi-id').textContent    = usuario.identificacion;
    document.getElementById('pi-name').textContent  = usuario.nombreCompleto;
    document.getElementById('pi-phone').textContent = usuario.celular;
    document.getElementById('pi-email').textContent = usuario.email || '—';
    document.getElementById('pi-user').textContent  = '@' + usuario.usuario;
  },

  toggleProfileEdit(on) {
    document.getElementById('profile-edit-mode').style.display = on ? '' : 'none';
    document.getElementById('profile-view-mode').style.display = on ? 'none' : '';
    if (on) {
      document.getElementById('profile-edit-name').value  = AppController.currentUser.nombreCompleto;
      document.getElementById('profile-edit-phone').value = AppController.currentUser.celular;
      document.getElementById('profile-edit-email').value = AppController.currentUser.email || '';
    }
  },

  saveProfile() {
    const name = getVal('profile-edit-name'), phone = getVal('profile-edit-phone'), email = getVal('profile-edit-email');
    const alertEl = document.getElementById('profile-alert');
    if (!name) { mostrarAlerta(alertEl, 'error', 'El nombre no puede estar vacío.'); return; }
    AppController.currentUser.editarPerfil({ nombreCompleto: name, celular: phone, email });
    AuthService.persistirUsuario(AppController.currentUser);
    mostrarAlerta(alertEl, 'success', '✅ Perfil actualizado correctamente.');
    setTimeout(() => { UIDashboard.toggleProfileEdit(false); UIDashboard.cargarPerfil(AppController.currentUser); UIDashboard.cargar(AppController.currentUser); }, 900);
  },

  doChangePass() {
    const usuario = getVal('chpass-user'), curr = getVal('chpass-current');
    const np = getVal('chpass-new'), np2 = getVal('chpass-new2');
    const alertEl = document.getElementById('chpass-alert');
    if (usuario !== AppController.currentUser.usuario) { mostrarAlerta(alertEl, 'error', 'Usuario incorrecto.'); return; }
    if (np !== np2) { mostrarAlerta(alertEl, 'error', 'Las contraseñas no coinciden.'); return; }
    try {
      AppController.currentUser.cambiarContrasena(curr, np);
      AuthService.persistirUsuario(AppController.currentUser);
      mostrarAlerta(alertEl, 'success', '✅ Contraseña cambiada correctamente.');
      setTimeout(() => AppController.openModal('profile'), 1100);
    } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
  },

  // ===== ADMIN CRUD =====
  cargarAdmin() {
    document.getElementById('topbar-title').textContent = 'Administración de Usuarios';
    const usuarios  = AdminService.listarUsuarios();
    const container = document.getElementById('admin-user-list');
    container.innerHTML = '';

    if (usuarios.length === 0) {
      container.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:3rem;">No hay usuarios registrados.</p>';
      return;
    }

    // Fila de cabecera
    const header = document.createElement('div');
    header.className = 'admin-grid-header';
    header.innerHTML = `
      <div></div>
      <div>Usuario</div>
      <div>💰 Ahorros</div>
      <div>🏦 Corriente</div>
      <div>💳 Crédito</div>
      <div style="text-align:right;">Acciones</div>`;
    container.appendChild(header);

    // Filas de usuarios
    usuarios.forEach(u => {
      const div = document.createElement('div');
      div.className = 'admin-user-card';
      const ini = u.nombreCompleto.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase();
      const ca  = u.getCuenta('ahorros');
      const cc  = u.getCuenta('corriente');
      const tc  = u.getCuenta('credito');
      div.innerHTML = `
        <div class="admin-avatar">${ini}</div>
        <div class="admin-user-info">
          <div class="auc-name">${u.nombreCompleto}</div>
          <div class="auc-username">@${u.usuario} &bull; ${u.identificacion}</div>
        </div>
        <div class="auc-saldo-cell auc-ahorros">
          <span class="val">$${formatearCOP(ca ? ca.saldo : 0)}</span>
        </div>
        <div class="auc-saldo-cell auc-corriente">
          <span class="val">$${formatearCOP(cc ? cc.saldo : 0)}</span>
        </div>
        <div class="auc-saldo-cell auc-credito">
          <span class="lbl">Cupo: $${formatearCOP(tc ? tc.cupo : 0)}</span>
          <span class="val">Deuda: $${formatearCOP(tc ? tc.deuda : 0)}</span>
        </div>
        <div class="admin-actions">
          <button class="btn btn-outline btn-sm" onclick="UIDashboard.openEditUser('${u.usuario}')">✏️ Editar</button>
          <button class="btn btn-ghost   btn-sm" onclick="abrirEditarSaldos('${u.usuario}')">💰 Saldos</button>
          <button class="btn btn-danger  btn-sm" onclick="UIDashboard.deleteUser('${u.usuario}')">🗑️ Eliminar</button>
        </div>`;
      container.appendChild(div);
    });
  },

  openEditUser(username) {
    const u = StorageService.cargarUsuarios().find(x => x.usuario === username);
    if (!u) return;
    _editingAdminUser = username;
    document.getElementById('add-user-title').textContent = '✏️ Editar usuario';
    document.getElementById('au-id').value    = u.identificacion;
    document.getElementById('au-name').value  = u.nombreCompleto;
    document.getElementById('au-phone').value = u.celular;
    document.getElementById('au-email').value = u.email || '';
    document.getElementById('au-user').value  = u.usuario;
    document.getElementById('au-pass').value  = '';
    AppController.openModal('add-user');
  },

  deleteUser(username) {
    if (!confirm(`¿Eliminar usuario @${username}? Esta acción no se puede deshacer.`)) return;
    try {
      AdminService.eliminarUsuario(username, AppController.currentUser.usuario);
      UIDashboard.cargarAdmin();
    } catch(e) { alert(e.message); }
  },

  submitAdminUser() {
    const id    = getVal('au-id'), name = getVal('au-name'), phone = getVal('au-phone');
    const email = getVal('au-email'), user = getVal('au-user').toLowerCase(), pass = getVal('au-pass');
    const alertEl = document.getElementById('add-user-alert');

    if (_editingAdminUser) {
      try {
        AdminService.actualizarUsuario(_editingAdminUser, { nombreCompleto: name, celular: phone, email }, pass || null);
        _editingAdminUser = null;
        mostrarAlerta(alertEl, 'success', '✅ Usuario actualizado.');
        setTimeout(() => { closeModal(); UIDashboard.cargarAdmin(); }, 900);
      } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
      return;
    }

    if (!id || !name || !phone || !user || !pass) { mostrarAlerta(alertEl, 'error', 'Completa todos los campos obligatorios.'); return; }
    const saldoA = parseFloat(document.getElementById('au-saldo-ahorros').value)   || 0;
    const saldoC = parseFloat(document.getElementById('au-saldo-corriente').value) || 0;
    const cupoTC = parseFloat(document.getElementById('au-cupo-credito').value)    || 0;
    try {
      AdminService.crearUsuario({ identificacion:id, nombreCompleto:name, celular:phone, email,
        usuario:user, contrasena:pass, saldoAhorros:saldoA, saldoCorriente:saldoC, cupoCredito:cupoTC });
      mostrarAlerta(alertEl, 'success', '✅ Usuario creado con las 3 cuentas.');
      setTimeout(() => { closeModal(); UIDashboard.cargarAdmin(); }, 900);
    } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
  }
};
