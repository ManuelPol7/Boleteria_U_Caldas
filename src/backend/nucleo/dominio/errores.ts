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

export class ErrorLocalidadNoEncontrada extends ErrorDominio {
  public constructor(mensaje = 'La localidad indicada no existe en el evento.') {
    super(mensaje);
    this.name = 'ErrorLocalidadNoEncontrada';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ErrorConflictoDominio extends ErrorDominio {
  public constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorConflictoDominio';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
