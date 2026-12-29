/**
 * StyleEdits.ts
 *
 * Criar, renomear e apagar um estilo de texto (DEC-034), PURO: o nome é a chave do estilo, então cada mudança passa também
 * pelos frames que o usam e pelos estilos que herdam dele. As funções que mudam recebem o template da receita do
 * `updateTemplate` e o alteram no lugar. A ordem do mapa conta: o primeiro estilo é o dos textos novos (`newTextStyle`).
 */

import { columnKey } from '../csv/ColumnMapper';
import type { TextFrame } from '../types/frame.types';
import type { EditxTemplate, TextStyleMap } from './TemplateSchema';

/** Por que um nome não serve. */
export type StyleNameProblem =
  | 'empty'
  /** Já existe, ou só difere em maiúsculas e acentos: na lista, os dois se confundiriam. */
  | 'taken'
  /** Só dígitos: o JavaScript põe essas chaves na frente das outras, e o estilo viraria o dos textos novos. */
  | 'number';

/**
 * O que impede o nome `name`, ou `null`.
 *
 * @param current - o estilo que vai receber o nome: ele mesmo não conta como repetido
 */
export function styleNameProblem(
  styles: TextStyleMap,
  name: string,
  current?: string,
): StyleNameProblem | null {
  const key = columnKey(name);
  if (key === '') return 'empty';
  if (/^\d+$/.test(key)) return 'number';
  // `__proto__` não vira chave de um objeto comum: o estilo sumiria.
  if (key === '__proto__') return 'taken';
  return Object.keys(styles).some((other) => other !== current && columnKey(other) === key)
    ? 'taken'
    : null;
}

/** Os textos do documento que usam o estilo `name` diretamente. */
const textsWith = (template: EditxTemplate, name: string): TextFrame[] =>
  template.pages.flatMap((page) =>
    page.frames.filter(
      (frame): frame is TextFrame => frame.type === 'text' && frame.textStyle === name,
    ),
  );

/** O nome de um estilo criado a partir de `parent`: «preço» dá «preço 2», e «preço 2» dá «preço 3». */
export function newStyleName(styles: TextStyleMap, parent: string): string {
  const base = parent.replace(/ \d+$/, '');
  let number = 2;
  while (styleNameProblem(styles, `${base} ${number}`) !== null) number += 1;
  return `${base} ${number}`;
}

/** Acrescenta no fim um estilo `name` que herda tudo de `parent`, e o põe nos textos `frameIds`. */
export function createStyle(
  template: EditxTemplate,
  name: string,
  parent: string,
  frameIds: readonly string[],
): void {
  template.textStyles[name] = { basedOn: parent };
  for (const frame of textsWith(template, parent)) {
    if (frameIds.includes(frame.id)) frame.textStyle = name;
  }
}

/** Troca o nome do estilo em todo lugar, sem mudar a ordem. */
export function renameStyle(template: EditxTemplate, from: string, to: string): void {
  // Antes de trocar o mapa: a busca é pelo nome velho.
  for (const frame of textsWith(template, from)) frame.textStyle = to;
  for (const style of Object.values(template.textStyles)) {
    if (style.basedOn === from) style.basedOn = to;
  }
  // Mapa refeito: acrescentar a chave nova e apagar a velha a levaria para o fim.
  template.textStyles = Object.fromEntries(
    Object.entries(template.textStyles).map(([name, style]) => [name === from ? to : name, style]),
  );
}

/**
 * Apaga o estilo. Os textos dele passam para `replacement`; os estilos que herdavam dele recebem o que vinha dele e passam a
 * herdar do pai dele (ou de ninguém), então a aparência deles não muda.
 *
 * @param replacement - o estilo que entra nos textos; `null` se nenhum o usa
 * @throws Error se há textos com o estilo e nenhum substituto.
 */
export function deleteStyle(
  template: EditxTemplate,
  name: string,
  replacement: string | null,
): void {
  const texts = textsWith(template, name);
  if (texts.length > 0) {
    if (replacement === null) throw new Error(`O estilo "${name}" está em uso.`);
    for (const frame of texts) frame.textStyle = replacement;
  }
  const styles = template.textStyles;
  const removed = styles[name];
  for (const [child, style] of Object.entries(styles)) {
    // O `basedOn` do filho vem no espalhamento, e o do apagado o substitui no fim.
    if (style.basedOn === name) {
      styles[child] = { ...removed, ...style, basedOn: removed.basedOn } as typeof removed;
    }
  }
  delete styles[name];
}
