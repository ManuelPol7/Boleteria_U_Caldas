export class ErrorDominio extends Error {
  public constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominio';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
