import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImageFrameDrawing } from '../canvas/FrameImage';
import type { ShapeFrameDrawing } from '../canvas/FrameShape';
import type { DocumentSettings } from '../template/TemplateSchema';
import type { TextFrameDrawing } from '../text/TextDrawing';
import { pageRaster, paintPage } from './PagePainter';
import type { PageContext, PageDrawings } from './PagePainter';

const A4: DocumentSettings = {
  width: 210,
  height: 297,
  unit: 'mm',
  dpi: 300,
  bleed: 3,
  colorMode: 'RGB',
  orientation: 'portrait',
};

const frame = { left: 10, top: 20, width: 100, height: 40 };
const base = (frameId: string, zIndex: number) => ({ frameId, zIndex, frame });

const shape = (id: string, zIndex: number): ShapeFrameDrawing => ({
  ...base(id, zIndex),
  kind: 'shape',
  path: id,
  fill: '#111111',
  stroke: { color: '#222222', width: 2, dash: [6, 4], cap: 'butt' },
});
const text = (id: string, zIndex: number): TextFrameDrawing => ({
  ...base(id, zIndex),
  kind: 'text',
  paths: [id],
  fill: '#333333',
  clip: frame,
});
const image = (id: string, zIndex: number, radius = 0): ImageFrameDrawing<CanvasImageSource> => ({
  ...base(id, zIndex),
  kind: 'image',
  path: id,
  image: { width: 1, height: 1, source: id as unknown as CanvasImageSource },
  place: { left: 1, top: 2, width: 3, height: 4 },
  radius,
});
const failed = (id: string) => ({ ...base(id, 9), kind: 'error' as const, message: 'x' });

/** Um contexto falso que anota cada chamada, e cada propriedade mudada, como texto. */
function recorder() {
  const calls: string[] = [];
  const context = new Proxy({} as Record<string, unknown>, {
    get:
      (_, name) =>
      (...args: unknown[]) =>
        calls.push(`${String(name)}(${args.map((arg) => JSON.stringify(arg)).join(',')})`),
    set: (_, name, value) => {
      calls.push(`${String(name)}=${String(value)}`);
      return true;
    },
  }) as unknown as PageContext;
  return { calls, context };
}

/** As chamadas de pintar a página com estes desenhos. */
function paint(drawings: Partial<PageDrawings<CanvasImageSource>>, document = A4): string[] {
  const { calls, context } = recorder();
  paintPage(context, document, pageRaster(document), {
    shapes: [],
    images: [],
    texts: [],
    ...drawings,
  });
  return calls;
}

beforeEach(() => {
  vi.stubGlobal(
    'Path2D',
    class {
      readonly data: string;
      constructor(data: string) {
        this.data = data;
      }
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('pageRaster', () => {
  it('AG1: mm e cm pela resolução do documento, sem a sangria; px sai 1:1 e sem resolução', () => {
    expect(pageRaster(A4)).toMatchObject({ width: 2480, height: 3508, dpi: 300 });
    expect(pageRaster({ ...A4, width: 21, height: 29.7, unit: 'cm', dpi: 150 })).toMatchObject({
      width: 1240,
      height: 1754,
    });
    expect(pageRaster({ ...A4, width: 1080, height: 1920, unit: 'px', bleed: 0 })).toEqual({
      width: 1080,
      height: 1920,
      scale: 1,
      dpi: null,
    });
  });
});

describe('paintPage', () => {
  it('AG2: fundo branco do tamanho da saída, e o canto do corte no canto do arquivo', () => {
    const calls = paint({});
    expect(calls).toContain('fillStyle=#FFFFFF');
    expect(calls).toContain('fillRect(0,0,2480,3508)');
    const [scale, , , , x] = JSON.parse(
      `[${/setTransform\((.*)\)/.exec(calls.filter((c) => c.startsWith('setTransform'))[1])?.[1]}]`,
    ) as number[];
    expect(scale).toBeCloseTo(300 / 96, 10);
    expect(x).toBeCloseTo((-3 / 25.4) * 300, 6); // 3 mm de sangria, em pixels da saída
  });

  it('AG3: a ordem é o zIndex e, no empate, forma, imagem, texto', () => {
    const calls = paint({
      texts: [text('T1', 1), text('T0', 0)],
      images: [image('I1', 1)],
      shapes: [shape('S1', 1), shape('S2', 2)],
    });
    const painted = calls.flatMap(
      (call) => /(?:fill\({"data":|drawImage\()"(\w+)"/.exec(call)?.[1] ?? [],
    );
    expect(painted).toEqual(['T0', 'S1', 'I1', 'T1', 'S2']);
  });

  it('AG4: erro e área reservada não pintam nada', () => {
    const empty = paint({}).length;
    const calls = paint({
      shapes: [failed('S')],
      texts: [failed('T')],
      images: [failed('I'), { ...base('P', 1), kind: 'placeholder', radius: 0 }],
    });
    expect(calls.slice(empty)).toEqual(Array(4).fill(['save()', 'restore()']).flat());
  });

  it('AG5: traço, tracejado e recorte ficam dentro do frame; raio limitado à metade de cada lado', () => {
    const calls = paint({ shapes: [shape('S', 0)], images: [image('I', 1, 500)] });
    const start = calls.indexOf('save()');
    expect(calls.slice(start)).toEqual([
      'save()',
      'fillStyle=#111111',
      'fill({"data":"S"})',
      'strokeStyle=#222222',
      'lineWidth=2',
      'lineCap=butt',
      'setLineDash([6,4])',
      'stroke({"data":"S"})',
      'restore()',
      'save()',
      'beginPath()',
      'roundRect(10,20,100,40,{"x":50,"y":20})',
      'clip()',
      'drawImage("I",1,2,3,4)',
      'restore()',
    ]);
  });
});
