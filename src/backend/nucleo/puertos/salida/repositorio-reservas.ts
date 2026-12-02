/** Puerto secundario para consultar ocupación de reservas y boletas por localidad. */
export interface RepositorioReservas {
  /**
   * Retorna el total de boletas ocupadas por cada identificador de localidad,
   * sumando únicamente reservas 'pagada' y reservas 'vigente' con expiraEn > ahora.
   */
  contarBoletasOcupadasPorLocalidades(
    localidadIds: readonly number[],
    ahora: Date
  ): Promise<Map<number, number>>;
}
