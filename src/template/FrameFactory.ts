/**
 * FrameFactory.ts
 *
 * Frames novos, PUROS (sem Fabric, sem DOM), testáveis em Node (DEC-033): um texto, uma forma, uma coluna do CSV ou uma
 * imagem da pasta, com tamanho pronto no centro da página, e a cópia de frames que já existem. Só montam o frame — quem o põe no documento, numa entrada de
 * desfazer, é o `EditorActions.ts`.
 */

import { fromPx, ptToPx, toPx } from '../canvas/PageGeometry';
import { drawOrder, MIN_FRAME_MM } from '../canvas/SelectionGeometry';
import { columnKey } from '../csv/ColumnMapper';
import type { Frame, OverflowConfig, ShapeKind, Transform } from '../types/frame.types';
import { resolveStyle } from './StyleRegistry';
import type { ColumnDef, DocumentUnit, EditxTemplate, Page } from './TemplateSchema';

/** O que se insere pela Toolbar: um texto fixo ou uma das formas que se desenham. */
export type NewFrameKind = 'text' | Extract<ShapeKind, 'rect' | 'ellipse' | 'line'>;

/** O conteúdo de um texto novo: vazio, não apareceria na página. */
export const NEW_TEXT = 'Texto';

/** Letra mínima (pt) de um frame que passa a diminuir a letra sem ter uma: o validador a exige nesse modo. */
export const DEFAULT_MIN_FONT_SIZE = 6;

/** Uma imagem da pasta do projeto, com o tamanho dela em px (para o frame nascer com a proporção certa). */
export interface PickedImage {
  /** Caminho relativo ao `.editx`. */
  path: string;
  width: number;
  height: number;
}

/** Por que uma coluna do CSV não se insere nesta página. */
export type ColumnBlock =
  /** A página não se repete por linha: no lote, o valor sairia em branco. */
  | 'fixed-page'
  /** Coluna de texto, e o documento não tem estilo. */
  | 'no-style';

/** Quanto o frame anda se já houver um igual no lugar, em mm. */
const OFFSET_MM = 5;
/** Altura do frame de uma linha, em mm: maior que o traço, para dar onde clicar. */
const LINE_HEIGHT_MM = 4;
/** Espessura do traço de uma linha nova, em mm. */
const LINE_STROKE_MM = 0.5;
/**
 * Folga da caixa do texto de tamanho FIXO sobre `fontSize × lineHeight`: a linha desenhada conta a altura da fonte
 * (1,22 na Montserrat, `TextLayout.ts`), e sem folga o texto já nasceria com a letra diminuída.
 */
const FIXED_TEXT_SLACK = 1.5;
/** Quanto da menor medida da página ocupa o maior lado de uma imagem nova. */
const IMAGE_SIZE = 0.4;
/** Cor da forma nova num documento sem cores da marca. */
const DEFAULT_COLOR = '#808080';

/** O começo do id de cada tipo. */
const ID_BASE: Record<NewFrameKind, string> = {
  text: 'frame-texto',
  rect: 'frame-retangulo',
  ellipse: 'frame-elipse',
  line: 'frame-linha',
};

/** `mm` na unidade do documento. */
const fromMm = (mm: number, unit: DocumentUnit): number => fromPx(toPx(mm, 'mm'), unit);

/** Arredondado a 0,01 da unidade, como o resto do editor grava. */
const round = (value: number): number => Math.round(value * 100) / 100;

function pageOf(template: EditxTemplate, pageId: string): Page {
  const page = template.pages.find((candidate) => candidate.id === pageId);
  if (page === undefined) throw new Error(`A página "${pageId}" não existe no template.`);
  return page;
}

/** Os ids de frame do documento inteiro: não se repetem nem entre páginas (o validador cobra). */
const usedIds = (template: EditxTemplate): Set<string> =>
  new Set(template.pages.flatMap((page) => page.frames.map((frame) => frame.id)));

/** `base-N` com o primeiro N livre a partir de `from`; o id escolhido passa a contar como usado. */
function takeId(used: Set<string>, base: string, from: number): string {
  let number = from;
  while (used.has(`${base}-${number}`)) number += 1;
  const id = `${base}-${number}`;
  used.add(id);
  return id;
}

/** O id do frame de uma coluna: `frame-preco`; ocupado, `frame-preco-2`. */
function columnId(used: Set<string>, column: string): string {
  const slug = columnKey(column)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const base = `frame-${slug === '' ? 'coluna' : slug}`;
  return used.has(base) ? takeId(used, base, 2) : base;
}

/** O `zIndex` que põe um frame na frente de todos os da página. */
const frontZ = (page: Page): number =>
  page.frames.reduce((top, frame) => Math.max(top, frame.zIndex + 1), 0);

/**
 * Os `transform` deslocados em diagonal, juntos, até nenhum cair exatamente em cima de um frame da página — senão o
 * novo esconderia o que já está lá, e pareceria que nada aconteceu.
 */
function freePlace(page: Page, unit: DocumentUnit, wanted: readonly Transform[]): Transform[] {
  const step = fromMm(OFFSET_MM, unit);
  const key = (t: Transform): string => [t.x, t.y, t.width, t.height].map(round).join(' ');
  const taken = new Set(page.frames.map((frame) => key(frame.transform)));
  let placed = [...wanted];
  while (placed.some((transform) => taken.has(key(transform)))) {
    placed = placed.map((t) => ({ ...t, x: round(t.x + step), y: round(t.y + step) }));
  }
  return placed;
}

/** O estilo de um texto novo: o primeiro do documento. `undefined` = não há estilo, e texto não se insere. */
export function newTextStyle(template: EditxTemplate): string | undefined {
  return Object.keys(template.textStyles)[0];
}

/** `width` × `height` no centro da área de corte, deslocado se já houver um frame igual ali. */
function centered(template: EditxTemplate, page: Page, width: number, height: number): Transform {
  const { width: pageWidth, height: pageHeight, unit } = template.document;
  return freePlace(page, unit, [
    {
      x: round((pageWidth - width) / 2),
      y: round((pageHeight - height) / 2),
      width: round(width),
      height: round(height),
      rotation: 0,
    },
  ])[0];
}

/** O que todo frame novo tem: na frente dos outros, destravado e visível. */
const baseOf = (page: Page) => ({ zIndex: frontZ(page), lock: false, visible: true });

/** É o estilo das colunas de moeda? Vale o nome, sem diferenciar maiúsculas e acento. */
export const isPriceStyle = (name: string): boolean => columnKey(name) === 'preco';

/** O estilo «preço» do documento, como o projeto novo o traz (`NewProject.ts`); `undefined` se ele não tem um. */
const priceStyle = (template: EditxTemplate): string | undefined =>
  Object.keys(template.textStyles).find(isPriceStyle);

/** O que um texto novo tem, fixo ou de coluna, com a caixa de uma linha vezes `slack`; `null` sem estilo no documento. */
function textBase(
  template: EditxTemplate,
  page: Page,
  overflow: OverflowConfig,
  slack: number,
  textStyle = newTextStyle(template),
) {
  if (textStyle === undefined) return null;
  const { fontSize, lineHeight } = resolveStyle(template.textStyles, textStyle);
  const height = fromPx(ptToPx(fontSize * lineHeight * slack), template.document.unit);
  return {
    ...baseOf(page),
    type: 'text' as const,
    textStyle,
    transform: centered(template, page, template.document.width * 0.6, height),
    overflow,
  };
}

/**
 * Um frame novo no centro da área de corte de `pageId`, na frente dos outros e com id livre (DEC-033). O texto usa o
 * primeiro estilo do documento e cresce para baixo; a forma usa a primeira cor da marca.
 *
 * @returns o frame, ou `null` se é texto e o documento não tem estilo.
 * @throws Error se a página não existe.
 */
export function newFrame(
  template: EditxTemplate,
  pageId: string,
  kind: NewFrameKind,
): Frame | null {
  const page = pageOf(template, pageId);
  const { width: pageWidth, height: pageHeight, unit } = template.document;
  const id = takeId(usedIds(template), ID_BASE[kind], 1);

  if (kind === 'text') {
    const base = textBase(template, page, { mode: 'grow-vertical', anchor: 'top-left' }, 1);
    return base === null ? null : { ...base, id, role: 'static', content: NEW_TEXT };
  }

  const color = template.palette.brand[0]?.hex ?? DEFAULT_COLOR;
  const side = Math.min(pageWidth, pageHeight) * 0.3;
  return {
    ...baseOf(page),
    id,
    type: 'shape',
    shape: kind,
    transform:
      kind === 'line'
        ? centered(template, page, pageWidth * 0.6, fromMm(LINE_HEIGHT_MM, unit))
        : centered(template, page, side, side),
    fill: kind === 'line' ? { type: 'none' } : { type: 'solid', color },
    stroke: { color, width: kind === 'line' ? LINE_STROKE_MM : 0, style: 'solid' },
    borderRadius: 0,
  };
}

/**
 * O que impede de inserir a coluna `type` em `pageId`, ou `null`. A página fixa é a que não se repete num documento com
 * alguma marcada (`isDataPage`); sem nenhuma marcada, a que recebe uma coluna passa a se repetir (`dataPages`).
 *
 * @throws Error se a página não existe.
 */
export function columnBlock(
  template: EditxTemplate,
  pageId: string,
  type: ColumnDef['type'],
): ColumnBlock | null {
  const page = pageOf(template, pageId);
  if (page.isDataPage !== true && template.pages.some((other) => other.isDataPage === true)) {
    return 'fixed-page';
  }
  return type === 'text' && newTextStyle(template) === undefined ? 'no-style' : null;
}

/**
 * Um frame novo ligado à coluna do CSV (DEC-033): texto ou imagem, pelo tipo dela. Moeda nasce no modo que diminui a
 * letra — preço comprido não quebra em duas linhas nem invade o que está embaixo — e com o estilo «preço», se o documento
 * tem um; o resto do texto usa o primeiro estilo e cresce para baixo.
 *
 * @returns o frame, ou `null` se `columnBlock` o impede.
 * @throws Error se a página não existe.
 */
export function newColumnFrame(
  template: EditxTemplate,
  pageId: string,
  column: ColumnDef,
): Frame | null {
  if (columnBlock(template, pageId, column.type) !== null) return null;
  const page = pageOf(template, pageId);
  const data = {
    id: columnId(usedIds(template), column.csvName),
    role: 'data' as const,
    csvColumn: column.csvName,
  };
  if (column.type === 'image') {
    const side = Math.min(template.document.width, template.document.height) * IMAGE_SIZE;
    return {
      ...baseOf(page),
      ...data,
      type: 'image',
      transform: centered(template, page, side, side),
      fit: 'contain',
      align: 'center',
      borderRadius: 0,
    };
  }
  const shrinks = column.format?.startsWith('currency:') === true;
  const base = textBase(
    template,
    page,
    shrinks
      ? { mode: 'fixed-shrink', anchor: 'top-left', minFontSize: DEFAULT_MIN_FONT_SIZE }
      : { mode: 'grow-vertical', anchor: 'top-left' },
    shrinks ? FIXED_TEXT_SLACK : 1,
    shrinks ? priceStyle(template) : undefined,
  );
  return base === null ? null : { ...base, ...data };
}

/**
 * Um frame novo com uma imagem da pasta do projeto (DEC-033), na proporção dela.
 *
 * @throws Error se a página não existe.
 */
export function newImageFrame(template: EditxTemplate, pageId: string, image: PickedImage): Frame {
  const page = pageOf(template, pageId);
  const { width: pageWidth, height: pageHeight, unit } = template.document;
  const longest = Math.max(image.width, image.height);
  const side = Math.min(pageWidth, pageHeight) * IMAGE_SIZE;
  // SVG sem tamanho declarado chega com 0 px: vira um quadrado. Faixa muito fina não fica abaixo do mínimo.
  const along = (pixels: number): number =>
    longest === 0 ? side : Math.max(fromMm(MIN_FRAME_MM, unit), (side * pixels) / longest);
  return {
    ...baseOf(page),
    id: takeId(usedIds(template), 'frame-imagem', 1),
    type: 'image',
    role: 'static',
    src: image.path,
    transform: centered(template, page, along(image.width), along(image.height)),
    fit: 'contain',
    align: 'center',
    borderRadius: 0,
  };
}

/**
 * Cópias dos frames `frameIds` da página, deslocadas juntas, na frente dos outros e na mesma ordem de desenho entre si
 * (DEC-033). O id sai do original: `frame-preco` vira `frame-preco-2`, e a cópia dele, `frame-preco-3`.
 *
 * @throws Error se a página não existe.
 */
export function duplicateFrames(
  template: EditxTemplate,
  pageId: string,
  frameIds: readonly string[],
): Frame[] {
  const page = pageOf(template, pageId);
  const { unit } = template.document;
  const step = fromMm(OFFSET_MM, unit);
  const originals = drawOrder(page.frames).filter((frame) => frameIds.includes(frame.id));
  const places = freePlace(
    page,
    unit,
    originals.map(({ transform: t }) => ({ ...t, x: round(t.x + step), y: round(t.y + step) })),
  );
  const used = usedIds(template);
  const front = frontZ(page);
  return originals.map((frame, index) => ({
    ...structuredClone(frame),
    id: takeId(used, frame.id.replace(/-\d+$/, ''), 2),
    transform: places[index],
    zIndex: front + index,
  }));
}
