/**
 * PagePainter.ts
 *
 * Pinta uma página pronta num contexto 2D, na resolução de saída (DEC-032). Recebe os MESMOS desenhos que o canvas do
 * editor recebe (`FrameText`, `FrameImage`, `FrameShape`), mas sem o Fabric, que precisa da página do navegador: isto roda
 * também num Web Worker, para o lote. O que é ajuda de edição não sai no arquivo: guia de sangria, área reservada e o
 * retângulo vermelho de erro.
 */

import type { ImageFrameDrawing } from '../canvas/FrameImage';
import type { ShapeFrameDrawing } from '../canvas/FrameShape';
import { CSS_PX_PER_INCH, pageBox } from '../canvas/PageGeometry';
import type { DocumentSettings } from '../template/TemplateSchema';
import type { TextFrameDrawing } from '../text/TextDrawing';

/** O tamanho do arquivo de saída. */
export interface PageRaster {
  /** Em pixels, sem a sangria. */
  width: number;
  height: number;
  /** Pixels da saída por px CSS do mundo dos desenhos. */
  scale: number;
  /** A resolução a gravar no arquivo; `null` em documento em px, que não tem tamanho físico. */
  dpi: number | null;
}

/** Os desenhos de uma página, como as funções `prepare…Drawings` os devolvem. */
export interface PageDrawings<T extends CanvasImageSource> {
  shapes: readonly ShapeFrameDrawing[];
  images: readonly ImageFrameDrawing<T>[];
  texts: readonly TextFrameDrawing[];
}

/** O contexto da saída: o do `OffscreenCanvas`, ou o de um `<canvas>`. */
export type PageContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

/**
 * O tamanho de saída do documento: em mm e cm, o tamanho de corte na resolução dele (`dpi`); em px, 1 para 1 — um story de
 * 1080×1920 dá um arquivo de 1080×1920, qualquer que seja o `dpi`.
 */
export function pageRaster(document: DocumentSettings): PageRaster {
  const { trimWidth, trimHeight } = pageBox(document);
  const dpi = document.unit === 'px' ? null : document.dpi;
  const scale = dpi === null ? 1 : dpi / CSS_PX_PER_INCH;
  return {
    width: Math.max(1, Math.round(trimWidth * scale)),
    height: Math.max(1, Math.round(trimHeight * scale)),
    scale,
    dpi,
  };
}

function paintShape(context: PageContext, drawing: ShapeFrameDrawing): void {
  if (drawing.kind !== 'shape') return;
  const path = new Path2D(drawing.path);
  if (drawing.fill !== null) {
    context.fillStyle = drawing.fill;
    context.fill(path);
  }
  const { stroke } = drawing;
  if (stroke === null) return;
  context.strokeStyle = stroke.color;
  context.lineWidth = stroke.width;
  context.lineCap = stroke.cap;
  context.setLineDash(stroke.dash ?? []);
  context.stroke(path);
}

function paintImage<T extends CanvasImageSource>(
  context: PageContext,
  drawing: ImageFrameDrawing<T>,
): void {
  if (drawing.kind !== 'image') return;
  const { frame, place, radius } = drawing;
  context.beginPath();
  // Cada eixo limitado à metade do lado, como o recorte do Fabric: raio maior que o frame dá uma elipse, não um erro.
  context.roundRect(frame.left, frame.top, frame.width, frame.height, {
    x: Math.min(radius, frame.width / 2),
    y: Math.min(radius, frame.height / 2),
  });
  context.clip();
  context.drawImage(drawing.image.source, place.left, place.top, place.width, place.height);
}

function paintText(context: PageContext, drawing: TextFrameDrawing): void {
  if (drawing.kind !== 'text') return;
  const { clip } = drawing;
  if (clip !== null) {
    context.beginPath();
    context.rect(clip.left, clip.top, clip.width, clip.height);
    context.clip();
  }
  context.fillStyle = drawing.fill;
  for (const line of drawing.paths) context.fill(new Path2D(line));
}

/**
 * Pinta a página inteira, com fundo branco. A ordem é a do canvas do editor (`CanvasEngine.relayer`): `zIndex`, e no empate
 * forma, imagem, texto.
 *
 * @param context - de um canvas do tamanho de `raster`
 */
export function paintPage<T extends CanvasImageSource>(
  context: PageContext,
  document: DocumentSettings,
  raster: PageRaster,
  drawings: PageDrawings<T>,
): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#FFFFFF';
  context.fillRect(0, 0, raster.width, raster.height);
  // Os desenhos contam a partir do canto da sangria; a saída começa no canto do corte.
  const { bleed } = pageBox(document);
  const { scale } = raster;
  context.setTransform(scale, 0, 0, scale, -bleed * scale, -bleed * scale);
  // Foto de câmera entra muito maior que o frame: a redução simples do navegador a deixa serrilhada.
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  const layers = [
    ...drawings.shapes.map((d) => ({ zIndex: d.zIndex, paint: () => paintShape(context, d) })),
    ...drawings.images.map((d) => ({ zIndex: d.zIndex, paint: () => paintImage(context, d) })),
    ...drawings.texts.map((d) => ({ zIndex: d.zIndex, paint: () => paintText(context, d) })),
  ].sort((a, b) => a.zIndex - b.zIndex); // estável: o empate fica na ordem acima
  for (const { paint } of layers) {
    // O recorte e o tracejado de um frame não podem valer para o seguinte.
    context.save();
    paint();
    context.restore();
  }
}
