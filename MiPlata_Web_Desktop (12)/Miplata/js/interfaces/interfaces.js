/**
 * INTERFACES del sistema bancario Mi Plata
 * Definen los contratos que deben cumplir las clases
 * En JavaScript se simula con documentación y validación en runtime
 */

/**
 * ITransaccionable — Interfaz para cuentas que pueden hacer transacciones
 * Métodos requeridos: consignar, retirar, consultarSaldo, obtenerMovimientos
 */
const ITransaccionable = {
  validar(objeto) {
    const metodos = ['consignar', 'retirar', 'consultarSaldo', 'obtenerMovimientos'];
    metodos.forEach(m => {
      if (typeof objeto[m] !== 'function') {
        throw new Error(`La clase no implementa ITransaccionable: falta el método ${m}()`);
      }
    });
    return true;
  }
};

/**
 * ITransferible — Interfaz para cuentas que soportan transferencias
 * Métodos requeridos: transferir, validarDestino
 */
const ITransferible = {
  validar(objeto) {
    const metodos = ['transferir', 'validarDestino'];
    metodos.forEach(m => {
      if (typeof objeto[m] !== 'function') {
        throw new Error(`La clase no implementa ITransferible: falta el método ${m}()`);
      }
    });
    return true;
  }
};

/**
 * IAutenticable — Interfaz para entidades que pueden autenticarse
 * Métodos requeridos: autenticar, cambiarContrasena
 */
const IAutenticable = {
  validar(objeto) {
    const metodos = ['autenticar', 'cambiarContrasena'];
    metodos.forEach(m => {
      if (typeof objeto[m] !== 'function') {
        throw new Error(`La clase no implementa IAutenticable: falta el método ${m}()`);
      }
    });
    return true;
  }
};
