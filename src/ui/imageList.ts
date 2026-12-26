/**
 * imageList.ts
 *
 * A parte PURA da lista de imagens da pasta (DEC-033), testável em Node: a busca pelo nome e quantas mostrar.
 */

import { columnKey } from '../csv/ColumnMapper';

/** Quantas imagens a lista mostra de uma vez: uma pasta com milhares de fotos travaria a tela. */
export const SHOWN_IMAGES = 200;

/**
 * As imagens cujo caminho tem todas as palavras de `query`, em qualquer ordem, sem diferenciar maiúsculas e acentos.
 *
 * @returns as primeiras `SHOWN_IMAGES` e quantas ficaram de fora.
 */
export function searchImages(
  paths: readonly string[],
  query: string,
): { shown: string[]; hidden: number } {
  const words = columnKey(query).split(/\s+/);
  const found = paths.filter((path) => {
    const key = columnKey(path);
    return words.every((word) => key.includes(word));
  });
  return { shown: found.slice(0, SHOWN_IMAGES), hidden: Math.max(0, found.length - SHOWN_IMAGES) };
}
