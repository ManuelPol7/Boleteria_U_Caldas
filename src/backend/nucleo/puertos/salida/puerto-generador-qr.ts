export interface PuertoGeneradorCodigo {
  generarCodigoUnicoBoleta(): string;
}

export interface PuertoGeneradorQR {
  generarImagenQR(codigoUnico: string): Promise<string>;
}
