/**
 * SERVICES — Capa de servicios
 * Maneja persistencia en localStorage y lógica de negocio
 */

const STORAGE_KEY = 'mi_plata_v3';
const SESSION_KEY = 'mi_plata_v3_session';

const StorageService = {
  cargarUsuarios() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw).map(d => Cliente.fromJSON(d));
    } catch(e) { console.error('Error cargando usuarios:', e); return []; }
  },

  guardarUsuarios(usuarios) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios.map(u => u.toJSON())));
  },

  obtenerSesion() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch(e) { return null; }
  },

  guardarSesion(usuario) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ usuario }));
  },

  cerrarSesion() {
    localStorage.removeItem(SESSION_KEY);
  }
};

const AuthService = {
  iniciarSesion(usuario, contrasena) {
    const usuarios = StorageService.cargarUsuarios();
    const u = usuarios.find(x => x.usuario === usuario);
    if (!u) throw new Error('Usuario no encontrado.');
    if (u.bloqueado) throw new Error('BLOQUEADO');
    const ok = u.autenticar(contrasena);
    StorageService.guardarUsuarios(usuarios);
    return { ok, usuario: u };
  },

  registrarCliente({ identificacion, nombreCompleto, celular, email, usuario, contrasena,
                     saldoAhorros, saldoCorriente, cupoCredito }) {
    const usuarios = StorageService.cargarUsuarios();
    if (usuarios.find(u => u.usuario === usuario)) {
      throw new Error('Ese nombre de usuario ya existe.');
    }
    const nuevo = new Cliente({
      identificacion, nombreCompleto, celular, email,
      usuario, contrasena,
      cuentas: [
        new CuentaAhorros(saldoAhorros || 0),
        new CuentaCorriente(saldoCorriente || 0),
        new TarjetaCredito(cupoCredito || 0)
      ]
    });
    usuarios.push(nuevo);
    StorageService.guardarUsuarios(usuarios);
    return nuevo;
  },

  persistirUsuario(usuarioActual) {
    const usuarios = StorageService.cargarUsuarios();
    const idx = usuarios.findIndex(u => u.usuario === usuarioActual.usuario);
    if (idx !== -1) { usuarios[idx] = usuarioActual; StorageService.guardarUsuarios(usuarios); }
  }
};

const AdminService = {
  listarUsuarios() { return StorageService.cargarUsuarios(); },

  actualizarUsuario(username, datos, nuevaContrasena) {
    const usuarios = StorageService.cargarUsuarios();
    const idx = usuarios.findIndex(u => u.usuario === username);
    if (idx === -1) throw new Error('Usuario no encontrado.');
    usuarios[idx].editarPerfil(datos);
    if (nuevaContrasena) usuarios[idx]._setContrasena(nuevaContrasena);
    StorageService.guardarUsuarios(usuarios);
    return usuarios[idx];
  },

  eliminarUsuario(username, usuarioActual) {
    if (username === usuarioActual) throw new Error('No puedes eliminarte a ti mismo.');
    const usuarios = StorageService.cargarUsuarios().filter(u => u.usuario !== username);
    StorageService.guardarUsuarios(usuarios);
  },

  crearUsuario({ identificacion, nombreCompleto, celular, email, usuario, contrasena,
                 saldoAhorros, saldoCorriente, cupoCredito }) {
    return AuthService.registrarCliente({
      identificacion, nombreCompleto, celular, email, usuario, contrasena,
      saldoAhorros, saldoCorriente, cupoCredito
    });
  }
};

// Inicializar usuario demo si no hay datos
function inicializarDatoDemo() {
  if (StorageService.cargarUsuarios().length > 0) return;
  const demo = new Cliente({
    id: '1', identificacion: '1234567890', nombreCompleto: 'Demo Usuario',
    celular: '3001234567', email: 'demo@miplata.co',
    usuario: 'demo', contrasena: '1234',
    cuentas: [
      new CuentaAhorros(500000),
      new CuentaCorriente(200000),
      new TarjetaCredito(1000000)
    ]
  });
  StorageService.guardarUsuarios([demo]);
}
