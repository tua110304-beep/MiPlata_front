/**
 * CLASE: CuentaAhorros  extends Cuenta
 * Herencia + Polimorfismo: retirar() aplica interés del 1.5%
 * Atributos: -tasaInteres: decimal
 */
class CuentaAhorros extends Cuenta {
  #tasaInteres;

  constructor(saldo) {
    super('ahorros', saldo || 0);
    this.#tasaInteres = 0.015; // 1.5% mensual
  }

  get tasaInteres() { return this.#tasaInteres; }

  // +retirar(monto: decimal) : void — POLIMORFISMO
  retirar(monto) {
    if (isNaN(monto) || monto <= 0) throw new Error('El monto debe ser mayor a cero.');
    if (monto > this._saldo) throw new Error('Fondos insuficientes. Saldo: $' + formatearCOP(this._saldo));
    const interes = this.calcularIntereses(monto);
    const total   = monto + interes;
    if (total > this._saldo) {
      throw new Error('Fondos insuficientes para cubrir retiro + interés 1.5%. Necesita: $' + formatearCOP(total));
    }
    this._saldo -= total;
    this.registrarMovimiento(
      new Movimiento(TipoMovimiento.RETIRO, monto, this._saldo,
        'Retiro $' + formatearCOP(monto) + ' | Interés 1.5%: $' + formatearCOP(interes))
    );
  }

  // +aplicarIntereses() : void
  aplicarIntereses() {
    const interes = this._saldo * this.#tasaInteres;
    this._saldo  += interes;
    this.registrarMovimiento(
      new Movimiento(TipoMovimiento.CONSIGNACION, interes, this._saldo,
        'Rendimiento interés mensual 1.5%: $' + formatearCOP(interes))
    );
  }

  // +calcularIntereses() : decimal
  calcularIntereses(monto) {
    return (monto !== undefined ? monto : this._saldo) * this.#tasaInteres;
  }

  // +transferir(destino: Cuenta, monto: decimal) : void — POLIMORFISMO
  transferir(cuentaDestino, monto) {
    if (!this.validarDestino(cuentaDestino)) throw new Error('No puedes transferir a la misma cuenta.');
    if (isNaN(monto) || monto <= 0) throw new Error('Monto inválido.');
    if (monto > this._saldo) throw new Error('Fondos insuficientes. Saldo: $' + formatearCOP(this._saldo));
    this._saldo -= monto;
    this.registrarMovimiento(
      new Movimiento(TipoMovimiento.TRANSFERENCIA_SALIDA, monto, this._saldo,
        'Transferencia a ' + labelTipo(cuentaDestino.tipo) + ' — $' + formatearCOP(monto))
    );
    cuentaDestino.transferirEntrada(monto, this.tipo);
  }

  toJSON() {
    return { ...super.toJSON(), tasaInteres: this.#tasaInteres };
  }

  static fromJSON(data) {
    const c = new CuentaAhorros(data.saldo);
    c._restoreFromJSON(data);
    return c;
  }
}
