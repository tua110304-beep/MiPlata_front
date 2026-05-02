/**
 * ENCAPSULAMIENTO — Clase Cliente
 * Todos los atributos son privados (#) según UML
 * -id, -identificacion, -nombreCompleto, -celular, -usuario, -contrasena,
 * -intentosFallidos, -bloqueado, -cuentas
 */
class Cliente {
  #id;
  #identificacion;
  #nombreCompleto;
  #celular;
  #email;
  #usuario;
  #contrasena;
  #intentosFallidos;
  #bloqueado;
  #cuentas;

  // Contador estático de clientes creados
  static #contadorClientes = 0;

  // El constructor siempre crea las 3 cuentas automáticamente
  constructor({ id, identificacion, nombreCompleto, celular, email, usuario, contrasena, cuentas }) {
    if (identificacion && !id) {
      const regex = /^[0-9]{5,12}$/;
      if (!regex.test(identificacion)) throw new Error('Identificación inválida (5-12 dígitos).');
    }
    Cliente.#contadorClientes++;
    this.#id               = id || Date.now().toString();
    this.#identificacion   = identificacion;
    this.#nombreCompleto   = nombreCompleto;
    this.#celular          = celular;
    this.#email            = email || '';
    this.#usuario          = usuario;
    this.#contrasena       = contrasena;
    this.#intentosFallidos = 0;
    this.#bloqueado        = false;
    // Siempre tiene las 3 cuentas
    this.#cuentas = cuentas || [
      new CuentaAhorros(0),
      new CuentaCorriente(0),
      new TarjetaCredito(0)
    ];
    if (this.#cuentas.length < 3) {
      if (!this.#cuentas.find(c => c.tipo === 'ahorros'))   this.#cuentas.push(new CuentaAhorros(0));
      if (!this.#cuentas.find(c => c.tipo === 'corriente')) this.#cuentas.push(new CuentaCorriente(0));
      if (!this.#cuentas.find(c => c.tipo === 'credito'))   this.#cuentas.push(new TarjetaCredito(0));
    }
  }

  // Getters — Encapsulamiento total
  get id()               { return this.#id; }
  get identificacion()   { return this.#identificacion; }
  get nombreCompleto()   { return this.#nombreCompleto; }
  get celular()          { return this.#celular; }
  get email()            { return this.#email; }
  get usuario()          { return this.#usuario; }
  get bloqueado()        { return this.#bloqueado; }
  get intentosFallidos() { return this.#intentosFallidos; }
  static get totalClientes() { return Cliente.#contadorClientes; }

  // +autenticar() : bool
  autenticar(contrasena) {
    if (this.#bloqueado) throw new Error('BLOQUEADO');
    if (contrasena !== this.#contrasena) {
      this.incrementarIntentos();
      return false;
    }
    this.resetearIntentos();
    return true;
  }

  // +incrementarIntentos() : void
  incrementarIntentos() {
    this.#intentosFallidos++;
    if (this.#intentosFallidos >= 3) this.#bloqueado = true;
  }

  // +resetearIntentos() : void
  resetearIntentos() { this.#intentosFallidos = 0; }

  // +cambiarContrasena() : void
  cambiarContrasena(actual, nueva) {
    if (actual !== this.#contrasena) throw new Error('Contraseña actual incorrecta.');
    if (!nueva || nueva.length < 4)  throw new Error('La nueva contraseña debe tener al menos 4 caracteres.');
    this.#contrasena = nueva;
  }

  // +editarPerfil() : void
  editarPerfil({ nombreCompleto, celular, email }) {
    if (nombreCompleto) this.#nombreCompleto = nombreCompleto;
    if (celular)        this.#celular        = celular;
    if (email !== undefined) this.#email     = email;
  }

  // Acceso a cuentas
  getCuenta(tipo)  { return this.#cuentas.find(c => c.tipo === tipo); }
  getCuentas()     { return this.#cuentas; }

  // Solo para uso interno del sistema (admin)
  _setContrasena(nueva) { this.#contrasena = nueva; }
  _desbloquear()        { this.#bloqueado = false; this.#intentosFallidos = 0; }

  toJSON() {
    return {
      id: this.#id, identificacion: this.#identificacion,
      nombreCompleto: this.#nombreCompleto, celular: this.#celular,
      email: this.#email, usuario: this.#usuario, contrasena: this.#contrasena,
      intentosFallidos: this.#intentosFallidos, bloqueado: this.#bloqueado,
      cuentas: this.#cuentas.map(c => c.toJSON())
    };
  }

  static fromJSON(data) {
    const cuentas = (data.cuentas || []).map(c => {
      if (c.tipo === 'ahorros')   return CuentaAhorros.fromJSON(c);
      if (c.tipo === 'corriente') return CuentaCorriente.fromJSON(c);
      if (c.tipo === 'credito')   return TarjetaCredito.fromJSON(c);
    }).filter(Boolean);

    const cli = new Cliente({ ...data, contrasena: data.contrasena, cuentas });
    cli.#intentosFallidos = data.intentosFallidos || 0;
    cli.#bloqueado        = data.bloqueado || false;
    return cli;
  }
}
