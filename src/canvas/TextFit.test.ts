/// <reference types="node" />
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { newColumnFrame } from '../template/FrameFactory';
import { newTemplate } from '../template/NewProject';
import type { EditxTemplate } from '../template/TemplateSchema';
import { FontRegistry } from '../text/FontRegistry';
import type { TextFrame } from '../types/frame.types';
import { tightTexts } from './TextFit';

const fonts = new FontRegistry(async (url) => {
  const buf = await readFile(new URL(`../../public${url}`, import.meta.url));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
});

/** Um A4 novo com o preço «R$ 9,99» na caixa em que ele nasce (dimensionada para 48 pt), e o estilo em `fontSize`. */
function withPrice(fontSize: number, change: Partial<TextFrame> = {}): EditxTemplate {
  const template = newTemplate('a4-portrait', {
    name: 'x',
    id: 'x',
    now: new Date(0),
    imageBasePath: '.',
  });
  const frame = newColumnFrame(template, 'page-1', {
    csvName: 'preco',
    label: 'preco',
    type: 'text',
    format: 'currency:BRL',
  });
  if (frame?.type !== 'text') throw new Error('não é texto');
  const { id, transform, zIndex, lock, visible, textStyle, overflow } = frame;
  template.pages[0].frames.push({
    ...{ id, transform, zIndex, lock, visible, textStyle, overflow },
    type: 'text',
    role: 'static',
    content: 'R$ 9,99',
    ...change,
  } as TextFrame);
  // Mapa NOVO: o `resolveStyle` guarda o resultado por mapa (DEC-015), e montar o frame já o consultou.
  const price = { ...template.textStyles['preço'], fontSize };
  return { ...template, textStyles: { ...template.textStyles, preço: price } };
}

describe('tightTexts', () => {
  it('AT1: o que cabe não aparece; o que a caixa diminui aparece com o tamanho que saiu', async () => {
    expect(await tightTexts(withPrice(48), 'preço', fonts)).toEqual([]);
    expect(await tightTexts(withPrice(72), 'preço', fonts)).toEqual([
      { frameId: 'frame-preco', pageId: 'page-1', asked: 72, used: 59, clipped: false },
    ]);
  });

  it('AT2: na caixa que corta, o tamanho fica e o texto sai cortado; a que cresce sempre cabe', async () => {
    const clip = withPrice(72, { overflow: { mode: 'fixed-clip', anchor: 'top-left' } });
    expect(await tightTexts(clip, 'preço', fonts)).toMatchObject([{ used: 72, clipped: true }]);
    const grow = withPrice(72, { overflow: { mode: 'grow-vertical', anchor: 'top-left' } });
    expect(await tightTexts(grow, 'preço', fonts)).toEqual([]);
  });

  it('AT3: escondido não conta; outro estilo não conta; o que herda dele conta', async () => {
    expect(await tightTexts(withPrice(72, { visible: false }), 'preço', fonts)).toEqual([]);
    expect(await tightTexts(withPrice(72), 'título', fonts)).toEqual([]);
    const derived = withPrice(72, { textStyle: 'preço grande' });
    const textStyles = { ...derived.textStyles, 'preço grande': { basedOn: 'preço' } };
    expect(await tightTexts({ ...derived, textStyles }, 'preço', fonts)).toHaveLength(1);
  });
});
