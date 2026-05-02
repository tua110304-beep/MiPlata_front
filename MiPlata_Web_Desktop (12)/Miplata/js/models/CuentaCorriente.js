/**
 * CLASE: CuentaCorriente  extends Cuenta
 * Herencia + Polimorfismo: retirar() permite sobregiro del 20%
 * Atributos: -porcentajeSobregiro, -limiteSobregiro
 */
class CuentaCorriente extends Cuenta {
  #porcentajeSobregiro;

  constructor(saldo) {
    super('corriente', saldo || 0);
    this.#porcentajeSobregiro = 0.20; // 20%
  }

  get porcentajeSobregiro() { return this.#porcentajeSobregiro; }

  // +calcularLimiteSobregiro() : decimal
  calcularLimiteSobregiro() {
    return this._saldo * (1 + this.#porcentajeSobregiro);
  }

  // +retirar(monto: decimal) : void — POLIMORFISMO
  retirar(monto) {
    if (isNaN(monto) || monto <= 0) throw new Error('El monto debe ser mayor a cero.');
    const limite = this.calcularLimiteSobregiro();
    if (monto > limite) {
      throw new Error('Supera el límite. Máximo con sobregiro 20%: $' + formatearCOP(limite));
    }
    this._saldo -= monto;
    this.registrarMovimiento(
      new Movimiento(TipoMovimiento.RETIRO, monto, this._saldo,
        'Retiro $' + formatearCOP(monto))
    );
  }

  // +transferir(destino: Cuenta, monto: decimal) : void — POLIMORFISMO
  transferir(cuentaDestino, monto) {
    if (!this.validarDestino(cuentaDestino)) throw new Error('No puedes transferir a la misma cuenta.');
    if (isNaN(monto) || monto <= 0) throw new Error('Monto inválido.');
    const limite = this.calcularLimiteSobregiro();
    if (monto > limite) throw new Error('Fondos insuficientes. Límite: $' + formatearCOP(limite));
    this._saldo -= monto;
    this.registrarMovimiento(
      new Movimiento(TipoMovimiento.TRANSFERENCIA_SALIDA, monto, this._saldo,
        'Transferencia a ' + labelTipo(cuentaDestino.tipo) + ' — $' + formatearCOP(monto))
    );
    cuentaDestino.transferirEntrada(monto, this.tipo);
  }

  toJSON() {
    return { ...super.toJSON(), porcentajeSobregiro: this.#porcentajeSobregiro };
  }

  static fromJSON(data) {
    const c = new CuentaCorriente(data.saldo);
    c._restoreFromJSON(data);
    return c;
  }
}
