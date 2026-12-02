export class ErrorDominio extends Error {
  public constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominio';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ErrorEventoNoEncontrado extends ErrorDominio {
  public constructor(mensaje = 'El evento indicado no existe.') {
    super(mensaje);
    this.name = 'ErrorEventoNoEncontrado';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
