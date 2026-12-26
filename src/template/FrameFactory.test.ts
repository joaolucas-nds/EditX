/// <reference types="node" />
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { FontRegistry } from '../text/FontRegistry';
import { layoutText } from '../text/TextLayout';
import { toPx } from '../canvas/PageGeometry';
import type { Frame } from '../types/frame.types';
import { catalogoSimplesExample } from './__examples__/catalogo-simples.example';
import {
  columnBlock,
  duplicateFrames,
  newColumnFrame,
  newFrame,
  newImageFrame,
  newTextStyle,
} from './FrameFactory';
import type { NewFrameKind } from './FrameFactory';
import type { ColumnDef, EditxTemplate } from './TemplateSchema';
import { resolveStyle } from './StyleRegistry';
import { validateTemplate } from './TemplateValidator';

const PAGE = 'page-produto';
const KINDS: readonly NewFrameKind[] = ['text', 'rect', 'ellipse', 'line'];

/** O exemplo com estes frames a mais na página de produto. */
function withFrames(...frames: (Frame | null)[]): EditxTemplate {
  const template = structuredClone(catalogoSimplesExample);
  template.pages[1].frames.push(...frames.filter((frame) => frame !== null));
  return template;
}

const make = (template: EditxTemplate, kind: NewFrameKind): Frame => {
  const frame = newFrame(template, PAGE, kind);
  if (frame === null) throw new Error('sem frame');
  return frame;
};

describe('newFrame', () => {
  it('AP1: cada tipo nasce válido, no centro da área de corte e na frente dos outros', () => {
    const { width, height } = catalogoSimplesExample.document;
    const top = Math.max(...catalogoSimplesExample.pages[1].frames.map((frame) => frame.zIndex));
    for (const kind of KINDS) {
      const frame = make(catalogoSimplesExample, kind);
      const { x, y, width: w, height: h } = frame.transform;
      expect(x + w / 2, kind).toBeCloseTo(width / 2, 1);
      expect(y + h / 2, kind).toBeCloseTo(height / 2, 1);
      expect(frame.zIndex, kind).toBe(top + 1);
      expect(validateTemplate(withFrames(frame)).ok, kind).toBe(true);
    }
  });

  it('AP2: o texto usa o primeiro estilo, cresce para baixo e tem a altura de uma linha', () => {
    const frame = make(catalogoSimplesExample, 'text');
    expect(frame).toMatchObject({
      type: 'text',
      role: 'static',
      content: 'Texto',
      textStyle: 'titulo-produto',
      overflow: { mode: 'grow-vertical', anchor: 'top-left' },
    });
    expect(frame.transform.height).toBeCloseTo((14 * 1.3 * 25.4) / 72, 1); // 14 pt × 1,3
  });

  it('AP3: sem estilo no documento, não há texto; as formas continuam', () => {
    const template = { ...catalogoSimplesExample, textStyles: {} };
    expect(newTextStyle(template)).toBeUndefined();
    expect(newFrame(template, PAGE, 'text')).toBeNull();
    expect(newFrame(template, PAGE, 'rect')).not.toBeNull();
  });

  it('AP4: a forma usa a primeira cor da marca, ou cinza; a linha tem traço, e as outras, só fundo', () => {
    expect(make(catalogoSimplesExample, 'rect')).toMatchObject({
      fill: { type: 'solid', color: '#E63946' },
      stroke: { width: 0 },
    });
    const line = make(catalogoSimplesExample, 'line');
    expect(line).toMatchObject({
      fill: { type: 'none' },
      stroke: { color: '#E63946', width: 0.5 },
    });
    const plain = { ...catalogoSimplesExample, palette: { brand: [] } };
    expect(make(plain, 'ellipse')).toMatchObject({ fill: { type: 'solid', color: '#808080' } });
  });

  it('AP5: o segundo igual sai deslocado 5 mm, com outro id; o terceiro, mais 5', () => {
    const first = make(catalogoSimplesExample, 'rect');
    const second = make(withFrames(first), 'rect');
    const third = make(withFrames(first, second), 'rect');
    expect([first.id, second.id, third.id]).toEqual([
      'frame-retangulo-1',
      'frame-retangulo-2',
      'frame-retangulo-3',
    ]);
    expect(second.transform.x - first.transform.x).toBeCloseTo(5, 2);
    expect(third.transform.y - first.transform.y).toBeCloseTo(10, 2);
  });

  it('AP6: o id não repete o de outra página, e a página vazia começa no fundo', () => {
    const template = structuredClone(catalogoSimplesExample);
    template.pages[0].frames.push(make(template, 'line'));
    template.pages[1].frames = [];
    expect(make(template, 'line')).toMatchObject({ id: 'frame-linha-2', zIndex: 0 });
  });

  it('AP7: num documento em px os tamanhos fixos são os mesmos, convertidos', () => {
    const template = structuredClone(catalogoSimplesExample);
    template.document = { ...template.document, unit: 'px', width: 1080, height: 1920 };
    const line = make(template, 'line');
    expect(line.transform).toMatchObject({ x: 216, width: 648 });
    expect(line.transform.height).toBeCloseTo(15.12, 2); // 4 mm
  });
});

describe('duplicateFrames', () => {
  const NOME = 'frame-nome-produto';
  const FOTO = 'frame-foto-produto';

  it('AP8: a cópia tem tudo do original, menos o id, o lugar e a camada', () => {
    const original = catalogoSimplesExample.pages[1].frames.find((frame) => frame.id === NOME);
    const [copy] = duplicateFrames(catalogoSimplesExample, PAGE, [NOME]);
    expect(copy).toEqual({
      ...original,
      id: `${NOME}-2`,
      zIndex: copy.zIndex,
      transform: { x: 15, y: 20, width: 190, height: 20, rotation: 0 },
    });
    expect(validateTemplate(withFrames(copy)).ok).toBe(true);
  });

  it('AP9: várias cópias andam juntas e mantêm a ordem de desenho entre si, na frente de todos', () => {
    const top = Math.max(...catalogoSimplesExample.pages[1].frames.map((frame) => frame.zIndex));
    // A ordem pedida não importa: vale a do desenho.
    const copies = duplicateFrames(catalogoSimplesExample, PAGE, [NOME, FOTO]);
    expect(copies.map((copy) => copy.id)).toEqual([`${FOTO}-2`, `${NOME}-2`]);
    expect(copies.map((copy) => copy.zIndex)).toEqual([top + 1, top + 2]);
  });

  it('AP10: duplicar o mesmo original duas vezes não empilha as cópias', () => {
    const [first] = duplicateFrames(catalogoSimplesExample, PAGE, [NOME]);
    const [second] = duplicateFrames(withFrames(first), PAGE, [NOME]);
    expect(second.id).toBe(`${NOME}-3`);
    expect(second.transform).toMatchObject({ x: 20, y: 25 });
  });
});

describe('newColumnFrame', () => {
  const column = (over: Partial<ColumnDef> = {}): ColumnDef => ({
    csvName: 'nome',
    label: 'Nome',
    type: 'text',
    format: null,
    ...over,
  });
  const make = (over: Partial<ColumnDef>, template = catalogoSimplesExample): Frame => {
    const frame = newColumnFrame(template, PAGE, column(over));
    if (frame === null) throw new Error('sem frame');
    return frame;
  };

  it('AP11: coluna de texto e de imagem nascem ligadas, válidas e no centro', () => {
    const text = make({});
    expect(text).toMatchObject({
      id: 'frame-nome',
      type: 'text',
      role: 'data',
      csvColumn: 'nome',
      overflow: { mode: 'grow-vertical' },
    });
    const image = make({ csvName: 'foto', type: 'image' });
    expect(image).toMatchObject({
      type: 'image',
      role: 'data',
      csvColumn: 'foto',
      fit: 'contain',
      transform: { x: 63, y: 106.5, width: 84, height: 84 }, // 40% de 210
    });
    expect(validateTemplate(withFrames(text, image)).ok).toBe(true);
  });

  it('AP12: moeda diminui a letra, e a caixa dá para uma linha no tamanho inteiro', async () => {
    const frame = make({ csvName: 'preco', format: 'currency:BRL' });
    if (frame.type !== 'text') throw new Error('não é texto');
    expect(frame.overflow).toEqual({ mode: 'fixed-shrink', anchor: 'top-left', minFontSize: 6 });
    const style = resolveStyle(catalogoSimplesExample.textStyles, frame.textStyle);
    const fonts = new FontRegistry(async (url) => {
      const buf = await readFile(new URL(`../../public${url}`, import.meta.url));
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
    });
    const { fontSize } = layoutText({
      text: 'R$ 1.234,56',
      font: await fonts.load(style.fontFamily, style.fontWeight),
      style,
      overflow: frame.overflow,
      width: toPx(frame.transform.width, 'mm'),
      height: toPx(frame.transform.height, 'mm'),
    });
    expect(fontSize).toBe(style.fontSize);
  });

  it('AP18: só a coluna de moeda nasce com o estilo «preço», e só se o documento tem um', () => {
    const template = structuredClone(catalogoSimplesExample);
    template.textStyles = { ...template.textStyles, Preço: { basedOn: 'titulo-produto' } };
    const price = { csvName: 'preco', format: 'currency:BRL' } as const;
    expect(make(price, template)).toMatchObject({ textStyle: 'Preço' });
    expect(make({ csvName: 'preco' }, template)).toMatchObject({ textStyle: 'titulo-produto' });
    expect(make(price)).toMatchObject({ textStyle: 'titulo-produto' });
  });

  it('AP13: o id sai do nome da coluna, sem acento nem espaço, e não repete', () => {
    expect(make({ csvName: ' Preço de Venda (R$)' }).id).toBe('frame-preco-de-venda-r');
    expect(make({ csvName: '価格' }).id).toBe('frame-coluna');
    const first = make({});
    const second = make({}, withFrames(first));
    expect(second.id).toBe('frame-nome-2');
    expect(second.transform.x - first.transform.x).toBeCloseTo(5, 2);
  });

  it('AP14: página fixa recusa; sem nenhuma página marcada, qualquer uma aceita', () => {
    expect(columnBlock(catalogoSimplesExample, 'page-capa', 'image')).toBe('fixed-page');
    expect(newColumnFrame(catalogoSimplesExample, 'page-capa', column())).toBeNull();
    expect(columnBlock(catalogoSimplesExample, PAGE, 'text')).toBeNull();
    const template = structuredClone(catalogoSimplesExample);
    for (const page of template.pages) delete page.isDataPage;
    expect(columnBlock(template, 'page-capa', 'text')).toBeNull();
  });

  it('AP15: sem estilo no documento, só a coluna de imagem entra', () => {
    const template = { ...catalogoSimplesExample, textStyles: {} };
    expect(columnBlock(template, PAGE, 'text')).toBe('no-style');
    expect(newColumnFrame(template, PAGE, column())).toBeNull();
    expect(columnBlock(template, PAGE, 'image')).toBeNull();
  });
});

describe('newImageFrame', () => {
  const size = (width: number, height: number) => {
    const frame = newImageFrame(catalogoSimplesExample, PAGE, { path: 'logo.png', width, height });
    return [frame.transform.width, frame.transform.height];
  };

  it('AP16: nasce na proporção da imagem, com o maior lado em 40% da menor medida da página', () => {
    expect(size(1000, 500)).toEqual([84, 42]);
    expect(size(500, 1000)).toEqual([42, 84]);
    expect(size(0, 0)).toEqual([84, 84]); // SVG sem tamanho
    expect(size(5000, 10)).toEqual([84, 1]); // nunca abaixo de 1 mm
  });

  it('AP17: é fixa, com o caminho escolhido, e válida', () => {
    const image = { path: 'imagens/logo.png', width: 10, height: 10 };
    const frame = newImageFrame(catalogoSimplesExample, 'page-capa', image);
    expect(frame).toMatchObject({ id: 'frame-imagem-1', role: 'static', src: 'imagens/logo.png' });
    expect(validateTemplate(withFrames(frame)).ok).toBe(true);
  });
});
