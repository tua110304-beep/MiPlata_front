/**
 * CLASE ABSTRACTA: Cuenta
 * Base para CuentaAhorros, CuentaCorriente y TarjetaCredito
 * Atributos según UML: #numeroCuenta, #saldo, #fechaApertura, #estado, #movimientos
 * Métodos: +consultarSaldo, +consignar, +retirar(abstracto), +obtenerMovimientos, +registrarMovimiento
 */
class Cuenta {
  #numeroCuenta;
  #saldo;
  #fechaApertura;
  #estado;
  #movimientos;
  #tipo;

  constructor(tipo, saldo) {
    if (new.target === Cuenta) {
      throw new Error('Cuenta es una clase abstracta y no puede instanciarse directamente.');
    }
    this.#numeroCuenta  = tipo.toUpperCase() + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    this.#tipo          = tipo;
    this.#saldo         = saldo || 0;
    this.#fechaApertura = new Date().toISOString();
    this.#estado        = EstadoCuenta.ACTIVA;
    this.#movimientos   = [];
  }

  // Getters — Encapsulamiento
  get numeroCuenta()  { return this.#numeroCuenta; }
  get tipo()          { return this.#tipo; }
  get saldo()         { return this.#saldo; }
  get fechaApertura() { return this.#fechaApertura; }
  get estado()        { return this.#estado; }
  get movimientos()   { return [...this.#movimientos].reverse(); }

  // Setter protegido para subclases
  set _saldo(valor)   { this.#saldo = valor; }
  get _saldo()        { return this.#saldo; }

  // +consultarSaldo() : decimal
  consultarSaldo() { return this.#saldo; }

  // +consignar(monto: decimal) : void
  consignar(monto) {
    if (isNaN(monto) || monto <= 0) {
      throw new Error('El monto debe ser un número positivo mayor a cero.');
    }
    this.#saldo += monto;
    this.registrarMovimiento(
      new Movimiento(TipoMovimiento.CONSIGNACION, monto, this.#saldo,
        'Consignación de $' + formatearCOP(monto))
    );
  }

  // +retirar(monto: decimal) : void — abstracto, implementado en subclases (POLIMORFISMO)
  retirar(monto) {
    throw new Error('El método retirar() debe implementarse en cada subclase. (Polimorfismo)');
  }

  // +obtenerMovimientos() : List<Movimiento>
  obtenerMovimientos() { return this.#movimientos; }

  // +registrarMovimiento(m: Movimiento) : void
  registrarMovimiento(movimiento) {
    this.#movimientos.push(movimiento);
  }

  // Transferencia entrada (recibe dinero)
  transferirEntrada(monto, tipoOrigen) {
    this.#saldo += monto;
    this.registrarMovimiento(
      new Movimiento(TipoMovimiento.TRANSFERENCIA_ENTRADA, monto, this.#saldo,
        'Transferencia recibida desde ' + labelTipo(tipoOrigen) + ' — $' + formatearCOP(monto))
    );
  }

  // +validarDestino(c: Cuenta) : bool
  validarDestino(cuentaDestino) {
    return cuentaDestino.numeroCuenta !== this.#numeroCuenta;
  }

  toJSON() {
    return {
      numeroCuenta: this.#numeroCuenta, tipo: this.#tipo,
      saldo: this.#saldo, fechaApertura: this.#fechaApertura,
      estado: this.#estado,
      movimientos: this.#movimientos.map(m => m.toJSON ? m.toJSON() : m)
    };
  }

  // Restaurar estado desde JSON (usado por subclases)
  _restoreFromJSON(data) {
    this.#numeroCuenta  = data.numeroCuenta;
    this.#fechaApertura = data.fechaApertura;
    this.#estado        = data.estado;
    this.#movimientos   = (data.movimientos || []).map(m => Movimiento.fromJSON(m));
  }
}
