/**
 * colorText.ts
 *
 * Cor digitada ↔ cor do `.editx` (DEC-026). PURO, testável em Node. O validador exige `#RRGGBB`
 * (DEC-013); o seletor do navegador devolve em minúsculas e quem digita esquece o `#`. Aqui tudo
 * vira `#RRGGBB` em maiúsculas — a forma do exemplo —, para a mesma cor nunca contar como
 * mudança só pela caixa das letras.
 */

/** Seis ou três dígitos hexadecimais, com ou sem `#`. */
const HEX = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

/**
 * Lê uma cor digitada.
 *
 * @param text `#1d3557`, `1D3557`, `#abc` ou `abc` (espaços nas pontas são ignorados).
 * @returns a cor como `#RRGGBB` em maiúsculas, ou `null` se não é uma cor.
 */
export function parseHexColor(text: string): string | null {
  const match = HEX.exec(text.trim());
  if (match === null) return null;
  const digits = match[1].length === 3 ? [...match[1]].map((d) => d + d).join('') : match[1];
  return `#${digits.toUpperCase()}`;
}
