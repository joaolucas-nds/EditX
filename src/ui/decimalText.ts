/**
 * decimalText.ts
 *
 * Número digitado ↔ texto mostrado, em pt-BR (DEC-026). PURO, testável em Node. Medido em
 * 2026-11-30: `Number('12,5')` dá `NaN` e `parseFloat('12,5')` dá 12 sem aviso — um campo
 * ingênuo gravaria o número errado. Aqui vírgula e ponto valem como separador decimal, e o resto
 * é recusado.
 */

/** Um número com sinal opcional e UM separador decimal (vírgula ou ponto); sem milhar. */
const DECIMAL = /^-?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/**
 * Lê o que foi digitado num campo de número.
 *
 * @param text o texto do campo, como está (espaços nas pontas são ignorados).
 * @returns o número, ou `null` se o texto não é um número (vazio, letras, «1.234,5»).
 */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (!DECIMAL.test(trimmed)) return null;
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/**
 * O número como o campo mostra: até 2 casas (a precisão do `.editx`, DEC-021), vírgula decimal,
 * sem zeros à direita e nunca `-0`.
 */
export function formatDecimal(value: number): string {
  const rounded = Math.round(value * 100) / 100 + 0;
  return String(rounded).replace('.', ',');
}
