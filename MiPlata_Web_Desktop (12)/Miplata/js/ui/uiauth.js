/**
 * UI AUTH — Módulo de autenticación
 * Maneja login, registro y recuperación de contraseña
 */

let _recoveryCode  = null;
let _recoveryEmail = null;

const UIAuth = {

  // ===== LOGIN =====
  doLogin() {
    const usuario    = getVal('login-user');
    const contrasena = document.getElementById('login-pass').value;
    const alertEl    = document.getElementById('login-alert');
    const counter    = document.getElementById('login-attempt-counter');
    const blockedDiv = document.getElementById('login-blocked');

    if (!usuario || !contrasena) { mostrarAlerta(alertEl, 'error', 'Completa todos los campos.'); return; }

    try {
      const { ok, usuario: u } = AuthService.iniciarSesion(usuario, contrasena);

      if (!ok) {
        if (u.bloqueado) {
          blockedDiv.style.display = '';
          counter.classList.add('hidden');
        } else {
          counter.textContent = `⚠️ Intento ${u.intentosFallidos}/3 — ${3 - u.intentosFallidos} restante(s)`;
          counter.classList.remove('hidden');
          mostrarAlerta(alertEl, 'error', 'Usuario o contraseña incorrectos.');
        }
        return;
      }

      // Login exitoso
      counter.classList.add('hidden');
      blockedDiv.style.display = 'none';
      ocultarAlerta(alertEl);
      document.getElementById('login-user').value = '';
      document.getElementById('login-pass').value = '';

      // Notificar al app principal
      AppController.onLoginSuccess(u);

    } catch(e) {
      if (e.message === 'BLOQUEADO') {
        blockedDiv.style.display = ''; counter.classList.add('hidden');
      } else {
        mostrarAlerta(alertEl, 'error', e.message);
      }
    }
  },

  // ===== REGISTRO =====
  doRegister() {
    const alertEl = document.getElementById('reg-alert');
    const id      = getVal('reg-id'),    name  = getVal('reg-name'), phone = getVal('reg-phone');
    const email   = getVal('reg-email'), user  = getVal('reg-user').toLowerCase();
    const pass    = getVal('reg-pass'),  pass2 = getVal('reg-pass2');
    const saldoAhorros   = parseFloat(getVal('reg-saldo-ahorros'))   || 0;
    const saldoCorriente = parseFloat(getVal('reg-saldo-corriente')) || 0;
    const cupoCredito    = parseFloat(getVal('reg-cupo-credito'))    || 0;

    if (!id || !name || !phone || !user || !pass) {
      mostrarAlerta(alertEl, 'error', 'Completa todos los campos obligatorios (*)'); return;
    }
    if (pass !== pass2) { mostrarAlerta(alertEl, 'error', 'Las contraseñas no coinciden.'); return; }
    if (pass.length < 4){ mostrarAlerta(alertEl, 'error', 'La contraseña debe tener mínimo 4 caracteres.'); return; }

    try {
      AuthService.registrarCliente({
        identificacion: id, nombreCompleto: name, celular: phone,
        email, usuario: user, contrasena: pass,
        saldoAhorros, saldoCorriente, cupoCredito
      });
      mostrarAlerta(alertEl, 'success', '✅ Cuenta creada con éxito. Ahora inicia sesión.');
      setTimeout(() => showScreen('login'), 1600);
    } catch(e) { mostrarAlerta(alertEl, 'error', '❌ ' + e.message); }
  },

  // ===== RECUPERAR CONTRASEÑA =====
  sendRecoveryCode() {
    const email   = getVal('recover-email');
    const alertEl = document.getElementById('recover-alert');
    if (!email) { mostrarAlerta(alertEl, 'error', 'Ingresa tu correo.'); return; }
    const u = StorageService.cargarUsuarios().find(x => x.email === email);
    if (!u) { mostrarAlerta(alertEl, 'error', 'No se encontró cuenta con ese correo.'); return; }
    _recoveryCode  = Math.floor(100000 + Math.random() * 900000).toString();
    _recoveryEmail = email;
    mostrarAlerta(alertEl, 'success', '✅ Código: ' + _recoveryCode + ' (en producción se envía por email)');
    document.getElementById('recover-code-group').style.display  = '';
    document.getElementById('recover-verify-btn').style.display  = '';
  },

  verifyRecoveryCode() {
    const alertEl = document.getElementById('recover-alert');
    if (getVal('recover-code') !== _recoveryCode) { mostrarAlerta(alertEl, 'error', 'Código incorrecto.'); return; }
    mostrarAlerta(alertEl, 'success', '✅ Código correcto. Ingresa tu nueva contraseña.');
    document.getElementById('recover-new-pass-group').style.display = '';
    document.getElementById('recover-verify-btn').style.display     = 'none';
  },

  confirmRecover() {
    const np = getVal('recover-newpass'), np2 = getVal('recover-newpass2');
    const alertEl = document.getElementById('recover-alert');
    if (!np || np !== np2) { mostrarAlerta(alertEl, 'error', 'Las contraseñas no coinciden.'); return; }
    const usuarios = StorageService.cargarUsuarios();
    const u = usuarios.find(x => x.email === _recoveryEmail);
    if (!u) { mostrarAlerta(alertEl, 'error', 'Error. Intenta de nuevo.'); return; }
    u._setContrasena(np); u._desbloquear();
    StorageService.guardarUsuarios(usuarios);
    mostrarAlerta(alertEl, 'success', '✅ Contraseña actualizada. Ya puedes iniciar sesión.');
    _recoveryCode = null; _recoveryEmail = null;
    setTimeout(() => showScreen('login'), 1500);
  }
};
