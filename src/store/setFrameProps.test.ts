import { describe, expect, it } from 'vitest';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { validateTemplate } from '../template/TemplateValidator';
import type { Frame } from '../types/frame.types';
import { createEditorStores } from './documentStore';
import type { EditorStores, FrameProps } from './documentStore';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const FUNDO = 'frame-fundo-capa';

/** O frame `id` no estado atual do documento. */
function frameOf(stores: EditorStores, id: string): Frame {
  for (const page of stores.document.getState().template.pages) {
    const frame = page.frames.find((candidate) => candidate.id === id);
    if (frame !== undefined) return frame;
  }
  throw new Error(`o frame ${id} sumiu`);
}

const open = () => createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });

describe('setFrameProps', () => {
  it('Y1: muda o campo, grava UMA entrada com o rótulo dado, e desfaz/refaz', () => {
    const stores = open();
    const doc = () => stores.document.getState();
    expect(doc().setFrameProps(NOME, { textStyle: 'preco-destaque' }, { label: 'estilo' })).toBe(
      true,
    );
    expect(frameOf(stores, NOME)).toMatchObject({ textStyle: 'preco-destaque' });
    expect(stores.history.getState().past.map((entry) => entry.label)).toEqual(['estilo']);
    doc().undo();
    expect(frameOf(stores, NOME)).toMatchObject({ textStyle: 'titulo-produto' });
    doc().redo();
    expect(frameOf(stores, NOME)).toMatchObject({ textStyle: 'preco-destaque' });
    expect(validateTemplate(doc().template).ok).toBe(true);
  });

  it('Y2: o mesmo conteúdo (objeto novo igual) não muda nada nem entra no histórico', () => {
    const stores = open();
    const fill = { type: 'solid', color: '#1D3557' } as const;
    expect(stores.document.getState().setFrameProps(FOTO, { fit: 'contain' })).toBe(false);
    expect(stores.document.getState().setFrameProps(FUNDO, { fill: { ...fill } })).toBe(false);
    expect(
      stores.document
        .getState()
        .setFrameProps(NOME, { overflow: { anchor: 'top-left', mode: 'grow-vertical' } }),
    ).toBe(false);
    expect(stores.history.getState().past).toHaveLength(0);
  });

  it('Y3: frame inválido, campo proibido ou frame inexistente lançam — e nada muda', () => {
    const stores = open();
    const set = (id: string, props: FrameProps) => () =>
      stores.document.getState().setFrameProps(id, props);
    expect(set(NOME, { textStyle: 'nao-existe' })).toThrow('nao-existe');
    expect(set(FUNDO, { fill: { type: 'solid', color: 'vermelho' } })).toThrow('#RRGGBB');
    expect(set(NOME, { overflow: { mode: 'fixed-shrink', anchor: 'top-left' } })).toThrow(
      'minFontSize',
    );
    expect(set(FOTO, { borderRadius: -1 })).toThrow('zero ou maior');
    expect(set(FOTO, { id: 'outro' } as unknown as FrameProps)).toThrow('"id"');
    expect(set(FOTO, { role: 'static' } as unknown as FrameProps)).toThrow('"role"');
    expect(set('nao-existe', { fit: 'cover' })).toThrow('nao-existe');
    expect(stores.history.getState().past).toHaveLength(0);
    expect(frameOf(stores, NOME)).toEqual(
      catalogoSimplesExample.pages[1].frames.find((frame) => frame.id === NOME),
    );
  });

  it('Y4: valor undefined apaga o campo opcional; desfazer o devolve', () => {
    const stores = open();
    expect(stores.document.getState().setFrameProps(FOTO, { fallback: undefined })).toBe(true);
    expect('fallback' in frameOf(stores, FOTO)).toBe(false);
    stores.document.getState().undo();
    expect(frameOf(stores, FOTO)).toMatchObject({ fallback: './imagens/_placeholder.png' });
  });
});

describe('setFramesProps', () => {
  it('Y5: vários frames numa entrada só; frame sem mudança não conta; desfazer volta todos', () => {
    const stores = open();
    const doc = () => stores.document.getState();
    expect(
      doc().setFramesProps({
        [FOTO]: { zIndex: 9 },
        [NOME]: { zIndex: 8 },
        [FUNDO]: { lock: true },
      }),
    ).toBe(true);
    expect(frameOf(stores, FOTO)).toMatchObject({ zIndex: 9 });
    expect(frameOf(stores, NOME)).toMatchObject({ zIndex: 8 });
    expect(stores.history.getState().past.map((entry) => entry.label)).toEqual(['editar 2 frames']);
    doc().undo();
    expect(frameOf(stores, FOTO)).toMatchObject({ zIndex: 2 });
    expect(frameOf(stores, NOME)).toMatchObject({ zIndex: 3 });
  });

  it('Y6: um frame inválido no lote não deixa nenhum gravado', () => {
    const stores = open();
    expect(() =>
      stores.document.getState().setFramesProps({ [FOTO]: { zIndex: 5 }, [NOME]: { zIndex: 1.5 } }),
    ).toThrow('inteiro');
    expect(frameOf(stores, FOTO)).toMatchObject({ zIndex: 2 });
    expect(stores.history.getState().past).toHaveLength(0);
  });
});
