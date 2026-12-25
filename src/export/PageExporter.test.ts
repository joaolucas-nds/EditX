import { describe, expect, it } from 'vitest';
import type { ImageFrameDrawing } from '../canvas/FrameImage';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { renderRow } from '../template/TemplateRenderer';
import { pageProblems } from './PageExporter';

const table = {
  headers: ['nome', 'preco', 'arquivo_imagem'],
  rows: [['Coca', '9,9', 'coca.png']],
  lines: [2],
  overflowing: [],
};
const PHOTO = 'frame-foto-produto';
const base = { zIndex: 0, frame: { left: 0, top: 0, width: 1, height: 1 } };

/** A foto da página de produto desenhada a partir de `path`. */
const photo = (path: string): ImageFrameDrawing<CanvasImageSource> => ({
  ...base,
  frameId: PHOTO,
  kind: 'image',
  path,
  image: { width: 1, height: 1, source: null as unknown as CanvasImageSource },
  place: base.frame,
  radius: 0,
});

describe('pageProblems', () => {
  it('AK1: a substituta só é problema quando um arquivo foi pedido e não abriu', () => {
    const filled = renderRow(catalogoSimplesExample, table, 0).pages[1];
    const drawings = (path: string) => ({ shapes: [], texts: [], images: [photo(path)] });
    expect(pageProblems(filled, drawings('./imagens/coca.png'))).toEqual([]);
    expect(pageProblems(filled, drawings('./imagens/_placeholder.png'))).toEqual([
      { frameId: PHOTO, kind: 'fallback' },
    ]);
    // Sem CSV, a substituta é o que o frame tem a mostrar.
    const page = catalogoSimplesExample.pages[1];
    expect(pageProblems(page, drawings('./imagens/_placeholder.png'))).toEqual([]);
  });

  it('AK2: erro e área reservada ficaram de fora, na ordem dos frames da página', () => {
    const page = catalogoSimplesExample.pages[1];
    expect(
      pageProblems(page, {
        shapes: [],
        images: [{ ...base, frameId: PHOTO, kind: 'placeholder', radius: 0 }],
        texts: [{ ...base, frameId: 'frame-nome-produto', kind: 'error', message: 'x' }],
      }),
    ).toEqual([
      { frameId: 'frame-nome-produto', kind: 'left-out' },
      { frameId: PHOTO, kind: 'left-out' },
    ]);
  });
});
