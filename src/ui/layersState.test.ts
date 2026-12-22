import { describe, expect, it } from 'vitest';
import { findFrame, selectableFrames } from '../canvas/SelectionGeometry';
import { createEditorStores } from '../store/documentStore';
import type { EditorStores } from '../store/documentStore';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { Frame } from '../types/frame.types';
import {
  clickLayer,
  commitReorder,
  layersState,
  layerTitle,
  reorderZ,
  toggleLayer,
} from './layersState';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const PRECO = 'frame-preco-produto';
const TITULO = 'frame-titulo-capa';
const FUNDO = 'frame-fundo-capa';

const open = (pageId = 'page-produto') => createEditorStores(catalogoSimplesExample, { pageId });
const ids = (stores: EditorStores) =>
  layersState(stores.document.getState().template, stores.document.getState().pageId, []).map(
    (item) => item.frameId,
  );
const frame = (stores: EditorStores, id: string) =>
  findFrame(stores.document.getState().template, id) as Frame;

describe('layersState', () => {
  it('Z1: o da frente em cima, com nome derivado; empate de zIndex desempata como o desenho', () => {
    // Nome e preço têm zIndex 3 (empate): o preço vem depois na página, então fica na frente.
    expect(layersState(catalogoSimplesExample, 'page-produto', [NOME])).toEqual([
      {
        frameId: PRECO,
        type: 'text',
        title: 'Texto · {preco}',
        visible: true,
        lock: false,
        selectable: true,
        selected: false,
      },
      {
        frameId: NOME,
        type: 'text',
        title: 'Texto · {nome}',
        visible: true,
        lock: false,
        selectable: true,
        selected: true,
      },
      {
        frameId: FOTO,
        type: 'image',
        title: 'Imagem · {arquivo_imagem}',
        visible: true,
        lock: false,
        selectable: true,
        selected: false,
      },
    ]);
    // A capa: o fundo travado aparece, mas não se seleciona.
    expect(layersState(catalogoSimplesExample, 'page-capa', [])).toMatchObject([
      { frameId: TITULO, title: 'Texto · Ofertas de Verão', selectable: true },
      { frameId: FUNDO, title: 'Forma · retângulo', lock: true, selectable: false },
    ]);
  });

  it('Z2: nome derivado — primeira linha recortada, vazio, arquivo sem a pasta, sem arquivo', () => {
    const titulo = findFrame(catalogoSimplesExample, TITULO) as Frame;
    expect(
      layerTitle({ ...titulo, content: 'Uma linha bem comprida para o painel\nsegunda' } as Frame),
    ).toBe('Texto · Uma linha bem comprida para…');
    expect(layerTitle({ ...titulo, content: '  \nnada' } as Frame)).toBe('Texto · (vazio)');
    const foto = findFrame(catalogoSimplesExample, FOTO) as Frame;
    const fixa = { ...foto, role: 'static', src: 'imagens\\logo.png' } as unknown as Frame;
    expect(layerTitle(fixa)).toBe('Imagem · logo.png');
    expect(layerTitle({ ...fixa, src: '' } as Frame)).toBe('Imagem · (sem arquivo)');
  });
});

describe('reorderZ e commitReorder', () => {
  it('Z3: soltar a foto no topo renumera a página 0..n-1 na ordem nova; soltar no lugar não muda nada', () => {
    expect(reorderZ(catalogoSimplesExample, 'page-produto', FOTO, 0)).toEqual({
      [NOME]: 0,
      [PRECO]: 1,
      [FOTO]: 2,
    });
    // A foto é o item 2 de 3: as posições 2 e 3 são o mesmo lugar.
    expect(reorderZ(catalogoSimplesExample, 'page-produto', FOTO, 2)).toBeNull();
    expect(reorderZ(catalogoSimplesExample, 'page-produto', FOTO, 3)).toBeNull();
    // O preço (topo) para o fim: vai para o fundo.
    expect(reorderZ(catalogoSimplesExample, 'page-produto', PRECO, 3)).toEqual({
      [PRECO]: 0,
      [FOTO]: 1,
      [NOME]: 2,
    });
  });

  it('Z4: o arraste é UMA entrada; o desenho e a seleção seguem a lista; desfazer volta a ordem', () => {
    const stores = open();
    expect(commitReorder(stores, FOTO, 0)).toBe(true);
    expect(ids(stores)).toEqual([FOTO, PRECO, NOME]);
    expect(stores.history.getState().past.map((entry) => entry.label)).toEqual([`ordem ${FOTO}`]);
    // A ordem do clique no canvas (o último fica por cima) é a da lista ao contrário.
    const template = stores.document.getState().template;
    expect(selectableFrames(template, 'page-produto').map((f) => f.frameId)).toEqual([
      NOME,
      PRECO,
      FOTO,
    ]);
    expect(commitReorder(stores, FOTO, 0)).toBe(false);
    stores.document.getState().undo();
    expect(ids(stores)).toEqual([PRECO, NOME, FOTO]);
    expect(frame(stores, NOME)).toMatchObject({ zIndex: 3 });
  });
});

describe('clickLayer e toggleLayer', () => {
  it('Z5: clique seleciona; Shift soma e tira; travado não entra na seleção', () => {
    const stores = open('page-capa');
    const selected = () => stores.selection.getState().selectedIds;
    expect(clickLayer(stores, TITULO, false)).toBe(true);
    expect(selected()).toEqual([TITULO]);
    expect(clickLayer(stores, FUNDO, false)).toBe(false);
    expect(selected()).toEqual([TITULO]);
    const produto = open();
    expect(clickLayer(produto, FOTO, false)).toBe(true);
    expect(clickLayer(produto, NOME, true)).toBe(true);
    expect(produto.selection.getState().selectedIds).toEqual([FOTO, NOME]);
    expect(clickLayer(produto, FOTO, true)).toBe(true);
    expect(produto.selection.getState().selectedIds).toEqual([NOME]);
  });

  it('Z6: cadeado e olho — uma entrada cada, com rótulo; o frame que deixa de ser selecionável sai da seleção', () => {
    const stores = open();
    stores.selection.getState().select([FOTO, NOME]);
    expect(toggleLayer(stores, FOTO, 'lock')).toBe(true);
    expect(frame(stores, FOTO)).toMatchObject({ lock: true });
    expect(stores.selection.getState().selectedIds).toEqual([NOME]);
    expect(toggleLayer(stores, NOME, 'visible')).toBe(true);
    expect(frame(stores, NOME)).toMatchObject({ visible: false });
    expect(stores.selection.getState().selectedIds).toEqual([]);
    expect(toggleLayer(stores, FOTO, 'lock')).toBe(true);
    expect(stores.history.getState().past.map((entry) => entry.label)).toEqual([
      `travar ${FOTO}`,
      `esconder ${NOME}`,
      `destravar ${FOTO}`,
    ]);
    // Destravar não seleciona sozinho.
    expect(stores.selection.getState().selectedIds).toEqual([]);
  });
});
