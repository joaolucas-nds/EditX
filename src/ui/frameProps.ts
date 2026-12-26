/**
 * frameProps.ts
 *
 * A parte PURA das seções de texto, imagem e forma do PropertiesPanel (DEC-026, segunda parte),
 * testável em Node: o que cada seção mostra e como o valor escolhido ou digitado vira mudança no
 * frame (`setFrameProps`). Sem React — o `PropertySections.tsx` só desenha.
 */

import { findFrame } from '../canvas/SelectionGeometry';
import type { EditorStores, FrameProps } from '../store/documentStore';
import { DEFAULT_MIN_FONT_SIZE } from '../template/FrameFactory';
import { validateFrame } from '../template/FrameValidator';
import { resolveStyle } from '../template/StyleRegistry';
import type { ColumnFormat, EditxTemplate } from '../template/TemplateSchema';
import type {
  Frame,
  ImageFit,
  ImageFrame,
  ImageHorizontalAlign,
  OverflowMode,
  ShapeFill,
  ShapeStroke,
  StrokeStyle,
  TextFrame,
} from '../types/frame.types';
import { parseHexColor } from './colorText';
import { parseDecimal } from './decimalText';

/** As opções de cada lista, na ordem do painel (os nomes em pt-BR estão no `uiText.ts`). */
export const OVERFLOW_MODES: readonly OverflowMode[] = [
  'grow-vertical',
  'grow-horizontal',
  'fixed-shrink',
  'fixed-clip',
];
export const IMAGE_FITS: readonly ImageFit[] = ['contain', 'cover', 'fill', 'none'];
export const IMAGE_ALIGNS: readonly ImageHorizontalAlign[] = ['left', 'center', 'right'];
export const FILL_TYPES: readonly ShapeFill['type'][] = ['none', 'solid'];
export const STROKE_STYLES: readonly StrokeStyle[] = ['solid', 'dashed', 'dotted'];

/** Os formatos de coluna que a tela oferece (DEC-033, parte 3); o `.editx` aceita outras moedas e datas. */
export const COLUMN_FORMATS = [
  null,
  'currency:BRL',
  'date:DD/MM/YYYY',
  'uppercase',
  'lowercase',
] as const satisfies readonly ColumnFormat[];

/** Os valores do estilo resolvido, mostrados só para ler: o estilo se escolhe, não se edita. */
export interface StyleSummary {
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  color: string;
}

/**
 * Uma coluna na lista. `mapped: false` = a coluna do frame não está no `csvMapping` com o tipo do
 * frame: aparece mesmo assim, para a lista não mostrar outra no lugar dela.
 */
export interface ColumnOption {
  csvName: string;
  label: string;
  mapped: boolean;
}

/** De onde vem o conteúdo: fixo (o texto ou o caminho) ou uma coluna do CSV. */
export type SourceState =
  | { role: 'static'; value: string }
  | {
      role: 'data';
      column: string;
      columns: ColumnOption[];
      /** O formato da coluna; `undefined` = não se escolhe (coluna de imagem, ou fora do mapeamento). */
      format?: ColumnFormat;
    };

/** O que a seção do tipo do frame mostra. */
export type FrameSection =
  | {
      type: 'text';
      textStyle: string;
      /** Os estilos do documento, na ordem do `textStyles`. */
      styleNames: string[];
      /** `null` se o estilo não resolve (nome inexistente, ciclo). */
      style: StyleSummary | null;
      source: SourceState;
      mode: OverflowMode;
      /** Só no `fixed-shrink` (nos outros modos o motor não o usa). */
      minFontSize: number | null;
    }
  | {
      type: 'image';
      fit: ImageFit;
      align: ImageHorizontalAlign;
      borderRadius: number;
      source: SourceState;
    }
  | {
      type: 'shape';
      fill: ShapeFill;
      stroke: ShapeStroke;
      borderRadius: number;
      /** O raio só tem efeito no retângulo (JSDoc de `ShapeFrame.borderRadius`). */
      radiusEnabled: boolean;
    };

/** Cada campo das seções — o que `propChange` sabe gravar. */
export type PropKey =
  | 'textStyle'
  | 'content'
  | 'csvColumn'
  | 'overflowMode'
  | 'minFontSize'
  | 'fit'
  | 'align'
  | 'borderRadius'
  | 'src'
  | 'fillType'
  | 'fillColor'
  | 'strokeColor'
  | 'strokeWidth'
  | 'strokeStyle';

/** As colunas do tipo do frame (texto ou imagem); a atual entra no topo se não estiver entre elas. */
function columnsFor(template: EditxTemplate, frame: TextFrame | ImageFrame, current: string) {
  const columns: ColumnOption[] = template.csvMapping.columns
    .filter((column) => column.type === frame.type)
    .map((column) => ({ csvName: column.csvName, label: column.label, mapped: true }));
  if (!columns.some((column) => column.csvName === current)) {
    columns.unshift({ csvName: current, label: current, mapped: false });
  }
  return columns;
}

function sourceOf(template: EditxTemplate, frame: TextFrame | ImageFrame): SourceState {
  if (frame.role === 'data') {
    const definition = template.csvMapping.columns.find((c) => c.csvName === frame.csvColumn);
    return {
      role: 'data',
      column: frame.csvColumn,
      columns: columnsFor(template, frame, frame.csvColumn),
      ...(frame.type === 'text' && definition?.type === 'text' && { format: definition.format }),
    };
  }
  return { role: 'static', value: frame.type === 'text' ? frame.content : frame.src };
}

function styleSummary(template: EditxTemplate, name: string): StyleSummary | null {
  try {
    const { fontFamily, fontWeight, fontSize, color } = resolveStyle(template.textStyles, name);
    return { fontFamily, fontWeight, fontSize, color };
  } catch {
    return null;
  }
}

/** A seção do tipo de `frame`. */
export function frameSection(template: EditxTemplate, frame: Frame): FrameSection {
  switch (frame.type) {
    case 'text':
      return {
        type: 'text',
        textStyle: frame.textStyle,
        styleNames: Object.keys(template.textStyles),
        style: styleSummary(template, frame.textStyle),
        source: sourceOf(template, frame),
        mode: frame.overflow.mode,
        minFontSize:
          frame.overflow.mode === 'fixed-shrink' ? (frame.overflow.minFontSize ?? null) : null,
      };
    case 'image':
      return {
        type: 'image',
        fit: frame.fit,
        align: frame.align,
        borderRadius: frame.borderRadius,
        source: sourceOf(template, frame),
      };
    case 'shape':
      return {
        type: 'shape',
        fill: frame.fill,
        stroke: frame.stroke,
        borderRadius: frame.borderRadius,
        radiusEnabled: frame.shape === 'rect',
      };
  }
}

/** Número digitado, arredondado a 0,01 (a precisão do `.editx`), ou `null`. */
function decimal(text: string): number | null {
  const parsed = parseDecimal(text);
  return parsed === null ? null : Math.round(parsed * 100) / 100 + 0;
}

/** Medida em mm que não pode ser negativa (raio, espessura do traço). */
function nonNegative(text: string): number | null {
  const value = decimal(text);
  return value === null || value < 0 ? null : value;
}

/**
 * A mudança no frame para o valor `text` do campo `key` — texto digitado, opção escolhida ou cor
 * —, ou `null` se recusado: campo que não é deste frame, número ou cor que não se lê, medida
 * negativa. Opção fora da lista não é recusada aqui: o validador do `.editx` recusa no
 * `commitProp` (uma regra só).
 */
export function propChange(frame: Frame, key: PropKey, text: string): FrameProps | null {
  if (frame.type === 'text') {
    if (key === 'textStyle') return { textStyle: text };
    if (key === 'content') return frame.role === 'static' ? { content: text } : null;
    if (key === 'csvColumn') return frame.role === 'data' ? { csvColumn: text } : null;
    if (key === 'overflowMode') {
      // O `transform` não muda: a caixa guardada vira a do modo novo (armadilha da wo0029).
      const overflow = { ...frame.overflow, mode: text as OverflowMode };
      if (overflow.mode === 'fixed-shrink' && overflow.minFontSize === undefined) {
        overflow.minFontSize = DEFAULT_MIN_FONT_SIZE;
      }
      return { overflow };
    }
    if (key === 'minFontSize') {
      const value = decimal(text);
      return value === null || value <= 0
        ? null
        : { overflow: { ...frame.overflow, minFontSize: value } };
    }
    return null;
  }
  if (frame.type === 'image') {
    if (key === 'fit') return { fit: text as ImageFit };
    if (key === 'align') return { align: text as ImageHorizontalAlign };
    if (key === 'src') return frame.role === 'static' ? { src: text.trim() } : null;
    if (key === 'csvColumn') return frame.role === 'data' ? { csvColumn: text } : null;
    if (key === 'borderRadius') {
      const value = nonNegative(text);
      return value === null ? null : { borderRadius: value };
    }
    return null;
  }
  if (key === 'borderRadius') {
    const value = nonNegative(text);
    return value === null ? null : { borderRadius: value };
  }
  if (key === 'fillType') {
    if (text === 'none') return { fill: { type: 'none' } };
    // Ligar o preenchimento: com a cor do traço, para a forma não sumir nem ganhar cor solta.
    if (text === 'solid') {
      return {
        fill:
          frame.fill.type === 'solid' ? frame.fill : { type: 'solid', color: frame.stroke.color },
      };
    }
    return null;
  }
  if (key === 'strokeStyle') return { stroke: { ...frame.stroke, style: text as StrokeStyle } };
  if (key === 'strokeWidth') {
    const value = nonNegative(text);
    return value === null ? null : { stroke: { ...frame.stroke, width: value } };
  }
  if (key === 'fillColor' || key === 'strokeColor') {
    const color = parseHexColor(text);
    if (color === null) return null;
    return key === 'fillColor'
      ? { fill: { type: 'solid', color } }
      : { stroke: { ...frame.stroke, color } };
  }
  return null;
}

/**
 * Grava o valor `text` do campo `key` no frame `frameId` — o frame de QUANDO o campo ganhou o
 * foco (como o `commitGeometry`). Uma entrada de desfazer; recusado, inválido para o `.editx` ou
 * igual ao atual não muda nada.
 *
 * @returns se o documento mudou.
 */
export function commitProp(
  stores: EditorStores,
  frameId: string,
  key: PropKey,
  text: string,
): boolean {
  const { template } = stores.document.getState();
  const frame = findFrame(template, frameId);
  if (frame === undefined) return false;
  const change = propChange(frame, key, text);
  if (change === null) return false;
  // A mesma regra do store, antes: valor inválido é recusado em silêncio, não lança na tela.
  if (validateFrame({ ...frame, ...change }, Object.keys(template.textStyles)).length > 0) {
    return false;
  }
  return stores.document.getState().setFrameProps(frameId, change, { label: `${key} ${frameId}` });
}

/**
 * Muda o formato da coluna `csvName` (DEC-033, parte 3). É da COLUNA, não do frame: vale para todos os frames ligados a
 * ela e para o nome dos arquivos gerados. O estilo e o ajuste do texto dos frames que já existem ficam como estão. Uma
 * entrada de desfazer.
 *
 * @returns se o documento mudou.
 */
export function commitColumnFormat(
  stores: EditorStores,
  csvName: string,
  format: ColumnFormat,
): boolean {
  return stores.document.getState().updateTemplate(`formato de ${csvName}`, (draft) => {
    const column = draft.csvMapping.columns.find((candidate) => candidate.csvName === csvName);
    if (column !== undefined) column.format = format;
  });
}
