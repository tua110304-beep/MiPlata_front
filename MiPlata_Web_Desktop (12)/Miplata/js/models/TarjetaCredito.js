/**
 * CLASE: TarjetaCredito  extends Cuenta
 * Herencia + Polimorfismo
 * El saldo de la tarjeta = cupo disponible = cupo - deuda
 * Operaciones: comprar(), avance(), pagar()
 * NO permite: consignar, retirar ni transferir directamente
 */
class TarjetaCredito extends Cuenta {
  #cupo;
  #deuda;
  #numeroCuotas;

  constructor(cupo) {
    super('credito', 0);
    this.#cupo         = cupo || 0;
    this.#deuda        = 0;
    this.#numeroCuotas = 0;
  }

  // ===== GETTERS Y SETTERS PÚBLICOS/PROTEGIDOS =====
  get cupo()          { return this.#cupo; }
  get deuda()         { return this.#deuda; }
  get numeroCuotas()  { return this.#numeroCuotas; }

  // Sobreescribir: saldo = cupo disponible (cupo - deuda)
  get saldo()         { return this.#cupo - this.#deuda; }

  // Setters protegidos para operaciones internas
  set _cupo(val)      { this.#cupo  = val; }
  set _deuda(val)     { this.#deuda = val; }
  get _cupo()         { return this.#cupo; }
  get _deuda()        { return this.#deuda; }

  // ===== CALCULOS DE TASA =====

  // +calcularTasa(cuotas) : decimal  — tabla del PDF
  calcularTasa(cuotas) {
    if (cuotas <= 2) return 0;
    if (cuotas <= 6) return 0.019;
    return 0.023;
  }

  // +calcularCuotaMensual(capital, cuotas) : decimal
  // Fórmula: Cuota = (Capital × tasa) / (1 − (1 + tasa)^(−n))
  calcularCuotaMensual(capital, cuotas) {
    const tasa = this.calcularTasa(cuotas);
    if (tasa === 0) return capital / cuotas;
    return (capital * tasa) / (1 - Math.pow(1 + tasa, -cuotas));
  }

  // ===== OPERACIONES PERMITIDAS =====

  // +comprar(monto, cuotas) — genera deuda, consume cupo
  comprar(monto, cuotas) {
    if (isNaN(monto)  || monto  <= 0) throw new Error('El monto debe ser mayor a cero.');
    if (isNaN(cuotas) || cuotas <  1) throw new Error('Número de cuotas inválido (mínimo 1).');
    if (monto > this.saldo)           throw new Error('Cupo insuficiente. Disponible: $' + formatearCOP(this.saldo));

    const cuotaMensual = this.calcularCuotaMensual(monto, cuotas);
    const tasa         = this.calcularTasa(cuotas);
    this.#deuda       += monto;
    this.#numeroCuotas = cuotas;

    this.registrarMovimiento(new Movimiento(
      TipoMovimiento.COMPRA, monto, this.saldo,
      'Compra $' + formatearCOP(monto) +
      ' | ' + cuotas + ' cuota(s) de $' + formatearCOP(cuotaMensual) +
      ' | Tasa: ' + (tasa * 100).toFixed(1) + '%'
    ));
    return { cuotaMensual, tasa, totalPagar: cuotaMensual * cuotas };
  }

  // +avance(monto) — avance en efectivo, genera deuda con tasa 2.3%
  avance(monto) {
    if (isNaN(monto) || monto <= 0) throw new Error('El monto del avance debe ser mayor a cero.');
    if (monto > this.saldo)         throw new Error('Cupo insuficiente para el avance. Disponible: $' + formatearCOP(this.saldo));
    this.#deuda += monto;
    this.registrarMovimiento(new Movimiento(
      TipoMovimiento.COMPRA, monto, this.saldo,
      'Avance en efectivo $' + formatearCOP(monto) + ' | Tasa: 2.3%/mes'
    ));
    return monto;
  }

  // +pagar(monto) — abona deuda de la tarjeta
  pagar(monto) {
    if (isNaN(monto) || monto <= 0) throw new Error('El monto del pago debe ser mayor a cero.');
    if (this.#deuda === 0)          throw new Error('No tienes deuda pendiente en la tarjeta.');
    // Ajustar para no pagar más de lo que se debe
    const montoReal    = Math.min(monto, this.#deuda);
    this.#deuda        = Math.max(0, this.#deuda - montoReal);
    this.registrarMovimiento(new Movimiento(
      TipoMovimiento.PAGO_TARJETA, montoReal, this.saldo,
      'Pago a tarjeta $' + formatearCOP(montoReal) +
      ' | Deuda restante: $' + formatearCOP(this.#deuda)
    ));
    return montoReal;
  }

  // Recibir pago desde otra cuenta (Ahorros o Corriente)
  recibirPago(monto, tipoOrigen) {
    if (isNaN(monto) || monto <= 0) throw new Error('El monto debe ser mayor a cero.');
    if (this.#deuda === 0)          throw new Error('No tienes deuda pendiente en la tarjeta.');
    const montoReal = Math.min(monto, this.#deuda);
    this.#deuda     = Math.max(0, this.#deuda - montoReal);
    this.registrarMovimiento(new Movimiento(
      TipoMovimiento.PAGO_TARJETA, montoReal, this.saldo,
      'Pago recibido desde ' + labelTipo(tipoOrigen) +
      ' $' + formatearCOP(montoReal) +
      ' | Deuda restante: $' + formatearCOP(this.#deuda)
    ));
    return montoReal;
  }

  // ===== OPERACIONES SOBRESCRITAS — NO PERMITIDAS =====

  retirar(monto) {
    throw new Error('La tarjeta de crédito no permite retiros. Usa "Avance en efectivo".');
  }

  consignar(monto) {
    throw new Error('La tarjeta de crédito no permite consignaciones directas. Usa "Pagar deuda" desde Ahorros o Corriente.');
  }

  transferir(cuentaDestino, monto) {
    throw new Error('La tarjeta de crédito no puede hacer transferencias. Usa "Avance en efectivo".');
  }

  // Recibir transferencia entrante → se trata como pago de deuda
  transferirEntrada(monto, tipoOrigen) {
    if (this.#deuda > 0) {
      const montoReal = Math.min(monto, this.#deuda);
      this.#deuda    -= montoReal;
    } else {
      // Sin deuda: aumentar cupo disponible
      this.#cupo += monto;
    }
    this.registrarMovimiento(new Movimiento(
      TipoMovimiento.PAGO_TARJETA, monto, this.saldo,
      'Pago recibido desde ' + labelTipo(tipoOrigen) +
      ' $' + formatearCOP(monto) +
      ' | Deuda restante: $' + formatearCOP(this.#deuda)
    ));
  }

  // ===== SERIALIZACIÓN =====

  toJSON() {
    return {
      ...super.toJSON(),
      cupo: this.#cupo,
      deuda: this.#deuda,
      numeroCuotas: this.#numeroCuotas
    };
  }

  static fromJSON(data) {
    const c = new TarjetaCredito(data.cupo || 0);
    c.#deuda        = data.deuda        || 0;
    c.#numeroCuotas = data.numeroCuotas || 0;
    c._restoreFromJSON(data);
    return c;
  }
}
