import { describe, expect, it } from 'vitest';
import type { Frame } from '../types/frame.types';
import { catalogoSimplesExample } from './__examples__/catalogo-simples.example';
import { duplicateFrames, newFrame, newTextStyle } from './FrameFactory';
import type { NewFrameKind } from './FrameFactory';
import type { EditxTemplate } from './TemplateSchema';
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
