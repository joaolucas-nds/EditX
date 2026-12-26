/// <reference types="node" />
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { ptToPx, toPx } from '../canvas/PageGeometry';
import { dataPages } from '../export/OutputName';
import { FontRegistry } from '../text/FontRegistry';
import { layoutText } from '../text/TextLayout';
import { columnBlock, newColumnFrame, newFrame } from './FrameFactory';
import { newTemplate, PROJECT_FORMATS } from './NewProject';
import type { ProjectFormat } from './NewProject';
import { resolveStyle } from './StyleRegistry';
import type { ColumnDef, EditxTemplate } from './TemplateSchema';
import { parseTemplate, serializeTemplate } from './TemplateSerializer';

const make = (format: ProjectFormat): EditxTemplate =>
  newTemplate(format, {
    name: 'Ofertas',
    id: 'id-1',
    now: new Date('2026-12-26T12:00:00Z'),
    imageBasePath: '.',
  });
const PRICE: ColumnDef = {
  csvName: 'preco',
  label: 'preco',
  type: 'text',
  format: 'currency:BRL',
};

const fonts = new FontRegistry(async (url) => {
  const buf = await readFile(new URL(`../../public${url}`, import.meta.url));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
});

describe('newTemplate', () => {
  it('AR1: cada formato é um .editx válido, que volta igual do arquivo', () => {
    expect(PROJECT_FORMATS.map(({ id }) => id)).toEqual([
      'a4-portrait',
      'a4-landscape',
      'story',
      'post',
    ]);
    for (const { id } of PROJECT_FORMATS) {
      const template = make(id);
      expect(parseTemplate(serializeTemplate(template)), id).toEqual({ ok: true, template });
    }
  });

  it('AR2: as medidas de cada formato; papel com sangria a 300 dpi, tela em px sem sangria', () => {
    expect(make('a4-portrait').document).toMatchObject({
      width: 210,
      height: 297,
      unit: 'mm',
      dpi: 300,
      bleed: 3,
      orientation: 'portrait',
    });
    expect(make('a4-landscape').document).toMatchObject({
      width: 297,
      height: 210,
      orientation: 'landscape',
    });
    expect(make('story').document).toMatchObject({ width: 1080, height: 1920, unit: 'px' });
    expect(make('post').document).toMatchObject({ width: 1080, height: 1080, bleed: 0 });
  });

  it('AR3: uma página em branco, e quatro estilos com o título primeiro', () => {
    const template = make('story');
    expect(template.pages.map((page) => page.frames)).toEqual([[]]);
    expect(Object.keys(template.textStyles)).toEqual(['título', 'subtítulo', 'texto', 'preço']);
    expect(newFrame(template, 'page-1', 'text')).toMatchObject({ textStyle: 'título' });
  });

  it('AR4: aceita coluna na página, e só a repete por linha depois de ter uma', () => {
    const template = make('post');
    expect(columnBlock(template, 'page-1', 'text')).toBeNull();
    expect(dataPages(template)).toEqual([]);
    const frame = newColumnFrame(template, 'page-1', PRICE);
    if (frame === null) throw new Error('sem frame');
    template.pages[0].frames.push(frame);
    expect(dataPages(template)).toEqual(template.pages);
  });

  it('AR5: em todo formato, um preço de quatro dígitos cabe sem diminuir a letra', async () => {
    for (const { id } of PROJECT_FORMATS) {
      const template = make(id);
      const frame = newColumnFrame(template, 'page-1', PRICE);
      if (frame?.type !== 'text') throw new Error('não é texto');
      expect(frame.textStyle, id).toBe('preço');
      const style = resolveStyle(template.textStyles, frame.textStyle);
      const { fontSize } = layoutText({
        text: 'R$ 1.234,56',
        font: await fonts.load(style.fontFamily, style.fontWeight),
        style,
        overflow: frame.overflow,
        width: toPx(frame.transform.width, template.document.unit),
        height: toPx(frame.transform.height, template.document.unit),
      });
      expect(fontSize, id).toBe(style.fontSize);
    }
  });

  it('AR6: a fonte de cada estilo existe no peso pedido', async () => {
    const { textStyles } = make('a4-portrait');
    for (const name of Object.keys(textStyles)) {
      const style = resolveStyle(textStyles, name);
      await expect(fonts.load(style.fontFamily, style.fontWeight), name).resolves.toBeDefined();
      expect(ptToPx(style.fontSize), name).toBeGreaterThan(16);
    }
  });
});
