/**
 * CLASE: Movimiento
 * Registra cada transacción bancaria
 * Atributos según UML: -id, -fechaHora, -tipo, -valor, -saldoPosterior, -descripcion
 */
class Movimiento {
  #id;
  #fechaHora;
  #tipo;
  #valor;
  #saldoPosterior;
  #descripcion;

  constructor(tipo, valor, saldoPosterior, descripcion) {
    this.#id             = Date.now() + '-' + Math.floor(Math.random() * 9999);
    this.#fechaHora      = new Date().toISOString();
    this.#tipo           = tipo;
    this.#valor          = valor;
    this.#saldoPosterior = saldoPosterior;
    this.#descripcion    = descripcion || '';
  }

  // Getters
  get id()             { return this.#id; }
  get fechaHora()      { return this.#fechaHora; }
  get tipo()           { return this.#tipo; }
  get valor()          { return this.#valor; }
  get saldoPosterior() { return this.#saldoPosterior; }
  get descripcion()    { return this.#descripcion; }

  // Setter para corregir tipo en transferencias
  set tipo(nuevoTipo)  { this.#tipo = nuevoTipo; }

  toJSON() {
    return {
      id: this.#id, fechaHora: this.#fechaHora, tipo: this.#tipo,
      valor: this.#valor, saldoPosterior: this.#saldoPosterior,
      descripcion: this.#descripcion
    };
  }

  static fromJSON(data) {
    const m = new Movimiento(data.tipo, data.valor, data.saldoPosterior, data.descripcion);
    return m;
  }
}
