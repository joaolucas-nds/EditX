import { describe, expect, it } from 'vitest';
import { findFrame } from '../canvas/SelectionGeometry';
import { createEditorStores } from '../store/documentStore';
import type { EditorStores } from '../store/documentStore';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { Frame } from '../types/frame.types';
import { commitGeometry, geometryChange, propertiesState } from './propertiesState';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const PRECO = 'frame-preco-produto';

const state = (selectedIds: string[], pageId = 'page-produto') =>
  propertiesState(catalogoSimplesExample, pageId, selectedIds);
const frame = (id: string): Frame => findFrame(catalogoSimplesExample, id) as Frame;
const transformOf = (stores: EditorStores, id: string) =>
  findFrame(stores.document.getState().template, id)?.transform;

describe('propertiesState', () => {
  it('Q1: nada selecionado, vários, ou um com posição e tamanho na unidade do documento', () => {
    expect(state([])).toEqual({ kind: 'none' });
    expect(state([FOTO, NOME])).toEqual({ kind: 'many', count: 2 });
    const one = state([FOTO]);
    expect(one.kind === 'one' && one.unit).toBe('mm');
    expect(one.kind === 'one' && one.frameType).toBe('image');
    expect(one.kind === 'one' && one.geometry.map((field) => [field.key, field.value])).toEqual([
      ['x', 10],
      ['y', 60],
      ['width', 190],
      ['height', 120],
    ]);
  });

  it('Q2: no texto que cresce na vertical, a altura fica desligada; o resto liga', () => {
    const nome = state([NOME]);
    expect(nome.kind === 'one' && nome.geometry.map((field) => field.enabled)).toEqual([
      true,
      true,
      true,
      false,
    ]);
    const preco = state([PRECO]);
    expect(preco.kind === 'one' && preco.geometry.every((field) => field.enabled)).toBe(true);
  });

  it('Q3: frame travado (ou de outra página) não conta', () => {
    expect(state(['frame-fundo-capa'], 'page-capa')).toEqual({ kind: 'none' });
    expect(state(['frame-titulo-capa'])).toEqual({ kind: 'none' });
    expect(state([FOTO, 'frame-titulo-capa'])).toMatchObject({ kind: 'one', frameId: FOTO });
  });
});

describe('geometryChange', () => {
  it('Q4: lê vírgula, arredonda a 0,01, segura o mínimo de 1 mm e recusa o inválido', () => {
    const foto = frame(FOTO);
    expect(geometryChange(foto, 'mm', 'x', '12,5')?.x).toBe(12.5);
    expect(geometryChange(foto, 'mm', 'y', '7.126')?.y).toBe(7.13);
    expect(geometryChange(foto, 'mm', 'x', '-4')?.x).toBe(-4);
    expect(geometryChange(foto, 'mm', 'width', '0,2')?.width).toBe(1);
    expect(geometryChange(foto, 'mm', 'x', 'abc')).toBeNull();
    expect(geometryChange(foto, 'mm', 'x', '')).toBeNull();
    // O resto do transform fica como estava.
    expect(geometryChange(foto, 'mm', 'x', '12,5')).toEqual({ ...foto.transform, x: 12.5 });
    // Campo desligado (altura do texto que cresce) não grava.
    expect(geometryChange(frame(NOME), 'mm', 'height', '50')).toBeNull();
  });
});

describe('commitGeometry', () => {
  it('Q5: confirmar grava UMA entrada de desfazer; valor igual ou recusado não grava', () => {
    const stores = createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
    expect(commitGeometry(stores, FOTO, 'x', '25')).toBe(true);
    expect(transformOf(stores, FOTO)?.x).toBe(25);
    expect(stores.history.getState().past).toHaveLength(1);
    expect(commitGeometry(stores, FOTO, 'x', '25,00')).toBe(false);
    expect(commitGeometry(stores, FOTO, 'x', 'x')).toBe(false);
    expect(stores.history.getState().past).toHaveLength(1);
    stores.document.getState().undo();
    expect(transformOf(stores, FOTO)?.x).toBe(10);
  });

  it('Q6: grava no frame de quando o campo ganhou o foco, mesmo com outra seleção agora', () => {
    const stores = createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
    stores.selection.getState().select([FOTO]);
    // O campo ganhou o foco com a FOTO; antes do blur, o clique selecionou o PREÇO.
    stores.selection.getState().select([PRECO]);
    expect(commitGeometry(stores, FOTO, 'y', '70')).toBe(true);
    expect(transformOf(stores, FOTO)?.y).toBe(70);
    expect(transformOf(stores, PRECO)?.y).toBe(40);
  });
});

describe('propertiesState — seções (wo0029)', () => {
  it('Q7: um frame traz a seção do tipo dele e as cores da marca', () => {
    const one = state([FOTO]);
    expect(one.kind === 'one' && one.section.type).toBe('image');
    expect(one.kind === 'one' && one.brand).toEqual([
      { name: 'primária', hex: '#E63946' },
      { name: 'secundária', hex: '#1D3557' },
    ]);
  });
});
