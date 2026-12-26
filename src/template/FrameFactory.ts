/**
 * FrameFactory.ts
 *
 * Frames novos, PUROS (sem Fabric, sem DOM), testáveis em Node (DEC-033): um texto ou uma forma com tamanho pronto no
 * centro da página, e a cópia de frames que já existem. Só montam o frame — quem o põe no documento, numa entrada de
 * desfazer, é o `EditorActions.ts`.
 */

import { fromPx, ptToPx, toPx } from '../canvas/PageGeometry';
import { drawOrder } from '../canvas/SelectionGeometry';
import type { Frame, ShapeKind, Transform } from '../types/frame.types';
import { resolveStyle } from './StyleRegistry';
import type { DocumentUnit, EditxTemplate, Page } from './TemplateSchema';

/** O que se insere pela Toolbar: um texto fixo ou uma das formas que se desenham. */
export type NewFrameKind = 'text' | Extract<ShapeKind, 'rect' | 'ellipse' | 'line'>;

/** O conteúdo de um texto novo: vazio, não apareceria na página. */
export const NEW_TEXT = 'Texto';

/** Quanto o frame anda se já houver um igual no lugar, em mm. */
const OFFSET_MM = 5;
/** Altura do frame de uma linha, em mm: maior que o traço, para dar onde clicar. */
const LINE_HEIGHT_MM = 4;
/** Espessura do traço de uma linha nova, em mm. */
const LINE_STROKE_MM = 0.5;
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
  const centered = (width: number, height: number): Transform =>
    freePlace(page, unit, [
      {
        x: round((pageWidth - width) / 2),
        y: round((pageHeight - height) / 2),
        width: round(width),
        height: round(height),
        rotation: 0,
      },
    ])[0];
  const base = {
    id: takeId(usedIds(template), ID_BASE[kind], 1),
    zIndex: frontZ(page),
    lock: false,
    visible: true,
  };

  if (kind === 'text') {
    const textStyle = newTextStyle(template);
    if (textStyle === undefined) return null;
    const { fontSize, lineHeight } = resolveStyle(template.textStyles, textStyle);
    return {
      ...base,
      type: 'text',
      role: 'static',
      content: NEW_TEXT,
      textStyle,
      transform: centered(pageWidth * 0.6, fromPx(ptToPx(fontSize * lineHeight), unit)),
      overflow: { mode: 'grow-vertical', anchor: 'top-left' },
    };
  }

  const color = template.palette.brand[0]?.hex ?? DEFAULT_COLOR;
  const side = Math.min(pageWidth, pageHeight) * 0.3;
  return {
    ...base,
    type: 'shape',
    shape: kind,
    transform:
      kind === 'line'
        ? centered(pageWidth * 0.6, fromMm(LINE_HEIGHT_MM, unit))
        : centered(side, side),
    fill: kind === 'line' ? { type: 'none' } : { type: 'solid', color },
    stroke: { color, width: kind === 'line' ? LINE_STROKE_MM : 0, style: 'solid' },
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
