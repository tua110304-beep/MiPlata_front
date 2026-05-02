/**
 * ENUMS del sistema bancario Mi Plata
 * Define los tipos de movimiento y estados de cuenta
 */

const TipoMovimiento = Object.freeze({
  CONSIGNACION:          'CONSIGNACION',
  RETIRO:                'RETIRO',
  TRANSFERENCIA_SALIDA:  'TRANSFERENCIA_SALIDA',
  TRANSFERENCIA_ENTRADA: 'TRANSFERENCIA_ENTRADA',
  COMPRA:                'COMPRA',
  PAGO_TARJETA:          'PAGO_TARJETA'
});

const EstadoCuenta = Object.freeze({
  ACTIVA:   'ACTIVA',
  INACTIVA: 'INACTIVA',
  BLOQUEADA:'BLOQUEADA'
});
