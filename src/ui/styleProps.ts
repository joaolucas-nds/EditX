/**
 * styleProps.ts
 *
 * A parte PURA do modo «estilo» do painel da direita (DEC-034), testável em Node: a lista dos estilos do documento, quem
 * usa cada um, os valores de um estilo com o que ele herda, e como o digitado vira mudança. O estilo é compartilhado
 * (DEC-014): mudar aqui muda todos os textos que o usam. Também criar, renomear e apagar (`StyleEdits.ts`). Sem React — o `StylePanel.tsx` só desenha.
 */

import type { EditorStores } from '../store/documentStore';
import {
  createStyle,
  deleteStyle,
  newStyleName,
  renameStyle,
  styleNameProblem,
} from '../template/StyleEdits';
import type { StyleNameProblem } from '../template/StyleEdits';
import { dependentsOf, resolveStyle } from '../template/StyleRegistry';
import type { EditxTemplate } from '../template/TemplateSchema';
import { FONT_CATALOG } from '../text/FontRegistry';
import type { TextAlign, TextCase, TextStyleProps, VerticalAlign } from '../types/frame.types';
import { parseHexColor } from './colorText';
import { parseDecimal } from './decimalText';

/** O que se edita. Fora: a família (há uma só) e `decoration`, que o motor não desenha (DEC-034). */
export type StyleKey = Exclude<keyof TextStyleProps, 'fontFamily' | 'decoration'>;

/** As opções de cada lista. Sem `justify`: o motor o desenha à esquerda (DEC-017). */
export const TEXT_ALIGNS: readonly TextAlign[] = ['left', 'center', 'right'];
export const VERTICAL_ALIGNS: readonly VerticalAlign[] = ['top', 'middle', 'bottom'];
export const TEXT_CASES: readonly TextCase[] = ['none', 'uppercase', 'lowercase', 'capitalize'];

/** Quantos textos usam um estilo diretamente, e em quantas páginas. */
export interface StyleUsage {
  texts: number;
  pages: number;
}

/** Um item da lista de estilos. */
export interface StyleItem extends StyleUsage {
  name: string;
  fontSize: number;
  color: string;
}

/** Um estilo aberto no painel. */
export interface StyleState {
  name: string;
  usage: StyleUsage;
  /** Os estilos que herdam deste, direto ou não: mudam junto no que não têm de próprio. */
  dependents: string[];
  /** De quem ele herda; `null` = de ninguém. */
  parent: string | null;
  /** Os valores que valem, com os herdados. */
  values: Readonly<TextStyleProps>;
  /** O que ele tem de próprio; num estilo sem pai, tudo. */
  own: ReadonlySet<keyof TextStyleProps>;
  /** Os pesos que a família tem, do mais fino ao mais grosso. */
  weights: number[];
  /** Os outros estilos do documento, para substituir este; vazio = é o último, e não se apaga. */
  others: string[];
}

/** Quem usa o estilo `name`. Conta também os textos escondidos: o estilo muda neles do mesmo jeito. */
export function styleUsage(template: EditxTemplate, name: string): StyleUsage {
  const counts = template.pages.map(
    (page) =>
      page.frames.filter((frame) => frame.type === 'text' && frame.textStyle === name).length,
  );
  return {
    texts: counts.reduce((sum, count) => sum + count, 0),
    pages: counts.filter((count) => count > 0).length,
  };
}

/** Os estilos do documento, na ordem dele. */
export function styleList(template: EditxTemplate): StyleItem[] {
  return Object.keys(template.textStyles).map((name) => {
    const { fontSize, color } = resolveStyle(template.textStyles, name);
    return { name, fontSize, color, ...styleUsage(template, name) };
  });
}

/** O estilo `name` para o painel, ou `null` se ele não existe. */
export function styleState(template: EditxTemplate, name: string): StyleState | null {
  const styles = template.textStyles;
  if (!Object.hasOwn(styles, name)) return null;
  const { basedOn, ...props } = styles[name];
  const values = resolveStyle(styles, name);
  const keys = Object.keys(props) as (keyof TextStyleProps)[];
  return {
    name,
    usage: styleUsage(template, name),
    dependents: dependentsOf(styles, name),
    parent: basedOn,
    values,
    own: new Set(keys.filter((key) => props[key] !== undefined)),
    weights: FONT_CATALOG.filter((face) => face.family === values.fontFamily)
      .map((face) => face.weight)
      .sort((a, b) => a - b),
    others: Object.keys(styles).filter((other) => other !== name),
  };
}

/** O número digitado, com até `places` casas, ou `null`. */
function decimal(text: string, places: number): number | null {
  const value = parseDecimal(text);
  const factor = 10 ** places;
  return value === null ? null : Math.round(value * factor) / factor + 0;
}

const positive = (value: number | null): number | null =>
  value !== null && value > 0 ? value : null;

const oneOf = <T extends string>(values: readonly T[], text: string): T | null =>
  values.find((value) => value === text) ?? null;

/** O valor do campo `key` para o texto digitado ou escolhido, ou `null` se recusado. */
export function styleValue(key: StyleKey, text: string): number | string | null {
  switch (key) {
    case 'fontWeight':
    case 'fontSize':
    case 'lineHeight':
      return positive(decimal(text, 2));
    case 'letterSpacing': {
      // O campo mostra % da letra; o `.editx` guarda em `em` (5% = 0,05).
      const percent = decimal(text, 2);
      return percent === null ? null : Math.round(percent * 100) / 10_000 + 0;
    }
    case 'color':
      return parseHexColor(text);
    case 'align':
      return oneOf(TEXT_ALIGNS, text);
    case 'verticalAlign':
      return oneOf(VERTICAL_ALIGNS, text);
    case 'transform':
      return oneOf(TEXT_CASES, text);
  }
}

/**
 * Grava o texto do campo `key` no estilo `name` — o de QUANDO o campo ganhou o foco. Uma entrada de desfazer; recusado ou
 * igual ao que já vale não muda nada.
 *
 * @returns se o documento mudou.
 */
export function commitStyle(
  stores: EditorStores,
  name: string,
  key: StyleKey,
  text: string,
): boolean {
  const { template, updateTemplate } = stores.document.getState();
  if (!Object.hasOwn(template.textStyles, name)) return false;
  const value = styleValue(key, text);
  if (value === null || resolveStyle(template.textStyles, name)[key] === value) return false;
  return updateTemplate(`${key} do estilo ${name}`, (draft) => {
    Object.assign(draft.textStyles[name], { [key]: value });
  });
}

/**
 * Devolve o campo `key` ao pai: o estilo deixa de ter um valor próprio e volta a seguir o dele. Num estilo sem pai não faz
 * nada — ele precisa de todos os valores.
 *
 * @returns se o documento mudou.
 */
export function inheritStyleProp(stores: EditorStores, name: string, key: StyleKey): boolean {
  const { template, updateTemplate } = stores.document.getState();
  if (!Object.hasOwn(template.textStyles, name)) return false;
  if (template.textStyles[name].basedOn === null) return false;
  return updateTemplate(`herdar ${key} no estilo ${name}`, (draft) => {
    const style = draft.textStyles[name];
    if (style.basedOn !== null) delete style[key];
  });
}

/** Os textos selecionados que usam o estilo `name`: são eles que recebem um estilo novo criado a partir dele. */
export function selectedTexts(
  template: EditxTemplate,
  selectedIds: readonly string[],
  name: string,
): string[] {
  return template.pages.flatMap((page) =>
    page.frames.flatMap((frame) =>
      frame.type === 'text' && frame.textStyle === name && selectedIds.includes(frame.id)
        ? [frame.id]
        : [],
    ),
  );
}

/**
 * Cria um estilo ligado a `parent` (DEC-034), que nasce igual a ele, e o põe nos textos selecionados que o usavam. Uma
 * entrada de desfazer.
 *
 * @returns o nome do estilo novo.
 */
export function createStyleFrom(stores: EditorStores, parent: string): string {
  const { template, updateTemplate } = stores.document.getState();
  const name = newStyleName(template.textStyles, parent);
  const texts = selectedTexts(template, stores.selection.getState().selectedIds, parent);
  updateTemplate(`criar o estilo ${name}`, (draft) => createStyle(draft, name, parent, texts));
  return name;
}

/**
 * Renomeia o estilo, nos frames e nos estilos que herdam dele, numa entrada de desfazer.
 *
 * @returns o nome que ficou, ou por que o digitado não serve (e aí nada muda).
 */
export function commitStyleName(
  stores: EditorStores,
  name: string,
  text: string,
): { name: string } | { problem: StyleNameProblem } {
  const { template, updateTemplate } = stores.document.getState();
  const next = text.trim();
  if (next === name || !Object.hasOwn(template.textStyles, name)) return { name };
  const problem = styleNameProblem(template.textStyles, next, name);
  if (problem !== null) return { problem };
  updateTemplate(`renomear o estilo ${name}`, (draft) => renameStyle(draft, name, next));
  return { name: next };
}

/**
 * Apaga o estilo, trocando-o por `replacement` nos textos que o usam, numa entrada de desfazer.
 *
 * @returns `false` se nada mudou: é o último estilo, o substituto não serve, ou falta um para os textos que o usam.
 */
export function removeStyleFrom(
  stores: EditorStores,
  name: string,
  replacement: string | null,
): boolean {
  const { template, updateTemplate } = stores.document.getState();
  const others = styleState(template, name)?.others ?? [];
  if (others.length === 0) return false;
  if (replacement === null ? styleUsage(template, name).texts > 0 : !others.includes(replacement)) {
    return false;
  }
  return updateTemplate(`apagar o estilo ${name}`, (draft) =>
    deleteStyle(draft, name, replacement),
  );
}
