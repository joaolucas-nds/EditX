/**
 * PageExporter.ts
 *
 * Uma página do template → os bytes de um PNG (DEC-032): prepara os desenhos com as mesmas funções do canvas, pinta e
 * codifica. Só usa o que existe também num Web Worker (`OffscreenCanvas`); o decodificador de imagem é injetado, porque o do
 * canvas usa `<img>`, que lá não existe.
 */

import { prepareImageDrawings } from '../canvas/FrameImage';
import type { ImageDecoder, ImageFrameDrawing } from '../canvas/FrameImage';
import { prepareShapeDrawings } from '../canvas/FrameShape';
import { prepareTextDrawings } from '../canvas/FrameText';
import type { ProjectFiles } from '../project/ProjectFiles';
import type { EditxTemplate, Page } from '../template/TemplateSchema';
import type { FontRegistry } from '../text/FontRegistry';
import { pageRaster, paintPage } from './PagePainter';
import type { PageDrawings } from './PagePainter';
import { withDpi } from './PngDensity';

/** Algo na página que não saiu como o template pede. */
export interface PageProblem {
  frameId: string;
  /** `left-out`: o frame não se desenha e ficou de fora; `fallback`: a imagem não abriu e saiu a substituta. */
  kind: 'left-out' | 'fallback';
}

export interface PagePng {
  bytes: Uint8Array<ArrayBuffer>;
  problems: PageProblem[];
}

export interface ExportDeps<T extends CanvasImageSource> {
  files: ProjectFiles;
  fonts: FontRegistry;
  decode: ImageDecoder<T>;
  /** Solta uma imagem já pintada (o `ImageBitmap` do Worker). */
  release?(source: T): void;
}

/** A imagem desenhada é a substituta porque o arquivo pedido não abriu? */
function usedFallback(page: Page, drawing: ImageFrameDrawing<unknown>): boolean {
  if (drawing.kind !== 'image') return false;
  const frame = page.frames.find((candidate) => candidate.id === drawing.frameId);
  // Frame ainda de dados não pediu arquivo nenhum (sem CSV, ou célula vazia): a substituta é o que ele tem a mostrar.
  return frame?.type === 'image' && frame.role === 'static' && frame.src !== drawing.path;
}

/** O que ficou de fora ou foi substituído, na ordem dos frames da página. */
export function pageProblems(page: Page, drawings: PageDrawings<CanvasImageSource>): PageProblem[] {
  const kinds = new Map<string, PageProblem['kind']>();
  for (const drawing of [...drawings.shapes, ...drawings.images, ...drawings.texts]) {
    if (drawing.kind === 'error' || drawing.kind === 'placeholder') {
      kinds.set(drawing.frameId, 'left-out');
    }
  }
  for (const drawing of drawings.images) {
    if (usedFallback(page, drawing)) kinds.set(drawing.frameId, 'fallback');
  }
  return page.frames.flatMap(({ id }) => {
    const kind = kinds.get(id);
    return kind === undefined ? [] : [{ frameId: id, kind }];
  });
}

/**
 * O PNG da página `pageId`, na resolução do documento e sem a sangria.
 *
 * @param template - para uma linha do CSV, já preenchido (`renderRow`)
 * @throws Error (promessa rejeitada) se a página não existe, ou se o navegador não aguenta o tamanho dela.
 */
export async function renderPagePng<T extends CanvasImageSource>(
  template: EditxTemplate,
  pageId: string,
  { files, fonts, decode, release }: ExportDeps<T>,
): Promise<PagePng> {
  const page = template.pages.find((candidate) => candidate.id === pageId);
  if (page === undefined) throw new Error(`A página "${pageId}" não existe no template.`);

  const [texts, images] = await Promise.all([
    prepareTextDrawings(template, pageId, fonts),
    prepareImageDrawings(template, pageId, files, decode),
  ]);
  const drawings = { shapes: prepareShapeDrawings(template, pageId), images, texts };

  const raster = pageRaster(template.document);
  const canvas = new OffscreenCanvas(raster.width, raster.height);
  // Sem transparência: a página é papel branco.
  const context = canvas.getContext('2d', { alpha: false });
  if (context === null) throw new Error('O navegador não criou o canvas da página.');
  paintPage(context, template.document, raster, drawings);
  for (const drawing of images) if (drawing.kind === 'image') release?.(drawing.image.source);

  // Página grande demais para o navegador: a codificação rejeita, e o erro sobe.
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return {
    bytes: raster.dpi === null ? bytes : withDpi(bytes, raster.dpi),
    problems: pageProblems(page, drawings),
  };
}
