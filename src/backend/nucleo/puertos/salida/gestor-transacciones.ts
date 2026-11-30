export interface GestorTransacciones {
  ejecutarEnTransaccion<T>(operacion: () => Promise<T>): Promise<T>;
}
