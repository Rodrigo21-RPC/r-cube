/** Lee un monto escrito en soles («12.50» o «12,50») como céntimos; NaN si no es un número. */
export function toCents(text: string): number {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(value) ? Math.round(value * 100) : Number.NaN;
}
