import { describe, expect, it } from 'vitest';
import { findFrame } from '../canvas/SelectionGeometry';
import { createEditorStores } from '../store/documentStore';
import type { EditorStores } from '../store/documentStore';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { Frame } from '../types/frame.types';
import { DEFAULT_MIN_FONT_SIZE } from '../template/FrameFactory';
import {
  COLUMN_FORMATS,
  commitColumnFormat,
  commitProp,
  frameSection,
  propChange,
} from './frameProps';

const FOTO = 'frame-foto-produto';
const NOME = 'frame-nome-produto';
const PRECO = 'frame-preco-produto';
const TITULO = 'frame-titulo-capa';
const FUNDO = 'frame-fundo-capa';

const frame = (id: string, template: EditxTemplate = catalogoSimplesExample): Frame =>
  findFrame(template, id) as Frame;
const section = (id: string, template: EditxTemplate = catalogoSimplesExample) =>
  frameSection(template, frame(id, template));
const open = () => createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
const now = (stores: EditorStores, id: string) => frame(id, stores.document.getState().template);

describe('frameSection', () => {
  it('X1: texto — estilo resolvido só para ler, coluna do tipo texto, modo e letra mínima', () => {
    expect(section(PRECO)).toEqual({
      type: 'text',
      textStyle: 'preco-destaque',
      styleNames: ['titulo-produto', 'preco-destaque', 'titulo-capa'],
      // Herdado de titulo-produto: a família; do próprio estilo: peso, tamanho e cor.
      style: { fontFamily: 'Montserrat', fontWeight: 800, fontSize: 22, color: '#E63946' },
      source: {
        role: 'data',
        column: 'preco',
        columns: [
          { csvName: 'nome', label: 'Nome do produto', mapped: true },
          { csvName: 'preco', label: 'Preço', mapped: true },
          { csvName: 'ativo', label: 'Ativo', mapped: true },
        ],
        format: 'currency:BRL',
      },
      mode: 'fixed-shrink',
      minFontSize: 12,
    });
    const titulo = section(TITULO);
    expect(titulo.type === 'text' && titulo.source).toEqual({
      role: 'static',
      value: 'Ofertas de Verão',
    });
    // Fora do fixed-shrink a letra mínima não aparece.
    expect(titulo.type === 'text' && titulo.minFontSize).toBeNull();
  });

  it('X2: imagem só lista colunas de imagem; coluna fora do mapeamento aparece no topo', () => {
    const foto = section(FOTO);
    expect(foto).toMatchObject({ type: 'image', fit: 'contain', align: 'center', borderRadius: 4 });
    expect(foto.type === 'image' && foto.source).toEqual({
      role: 'data',
      column: 'arquivo_imagem',
      columns: [{ csvName: 'arquivo_imagem', label: 'Foto do produto', mapped: true }],
    });
    const solta = structuredClone(catalogoSimplesExample);
    const nome = solta.pages[1].frames[0];
    if (nome.type === 'text' && nome.role === 'data') nome.csvColumn = 'sumiu';
    const lista = section(NOME, solta);
    expect(
      lista.type === 'text' && lista.source.role === 'data' && lista.source.columns[0],
    ).toEqual({ csvName: 'sumiu', label: 'sumiu', mapped: false });
  });

  it('X3: forma — preenchimento, traço, e o raio só ligado no retângulo', () => {
    expect(section(FUNDO)).toEqual({
      type: 'shape',
      fill: { type: 'solid', color: '#1D3557' },
      stroke: { color: '#1D3557', width: 0, style: 'solid' },
      borderRadius: 0,
      radiusEnabled: true,
    });
    const elipse = structuredClone(catalogoSimplesExample);
    const fundo = elipse.pages[0].frames[1];
    if (fundo.type === 'shape') fundo.shape = 'ellipse';
    expect(section(FUNDO, elipse)).toMatchObject({ radiusEnabled: false });
  });
});

describe('propChange', () => {
  it('X4: modo de ajuste — o transform não muda; fixed-shrink sem letra mínima ganha 6 pt', () => {
    expect(propChange(frame(NOME), 'overflowMode', 'fixed-shrink')).toEqual({
      overflow: { mode: 'fixed-shrink', anchor: 'top-left', minFontSize: DEFAULT_MIN_FONT_SIZE },
    });
    // Sair do fixed-shrink guarda a letra mínima (o validador aceita; voltar a encontra).
    expect(propChange(frame(PRECO), 'overflowMode', 'fixed-clip')).toEqual({
      overflow: { mode: 'fixed-clip', anchor: 'top-left', minFontSize: 12 },
    });
    expect(propChange(frame(PRECO), 'minFontSize', '9,5')).toEqual({
      overflow: { mode: 'fixed-shrink', anchor: 'top-left', minFontSize: 9.5 },
    });
    expect(propChange(frame(PRECO), 'minFontSize', '0')).toBeNull();
    expect(propChange(frame(PRECO), 'minFontSize', 'abc')).toBeNull();
  });

  it('X5: campo de outro papel ou de outro tipo é recusado', () => {
    expect(propChange(frame(NOME), 'content', 'x')).toBeNull(); // nome vem do CSV
    expect(propChange(frame(TITULO), 'csvColumn', 'nome')).toBeNull(); // título é fixo
    expect(propChange(frame(FOTO), 'src', 'a.png')).toBeNull(); // foto vem do CSV
    expect(propChange(frame(FOTO), 'textStyle', 'titulo-capa')).toBeNull();
    expect(propChange(frame(FUNDO), 'fit', 'cover')).toBeNull();
  });

  it('X6: medidas e cores — vírgula, 0,01, nada negativo, cor normalizada', () => {
    expect(propChange(frame(FOTO), 'borderRadius', '2,345')).toEqual({ borderRadius: 2.35 });
    expect(propChange(frame(FOTO), 'borderRadius', '-1')).toBeNull();
    const fundo = frame(FUNDO);
    expect(propChange(fundo, 'strokeWidth', '0,5')).toEqual({
      stroke: { color: '#1D3557', width: 0.5, style: 'solid' },
    });
    expect(propChange(fundo, 'strokeColor', 'e63946')).toEqual({
      stroke: { color: '#E63946', width: 0, style: 'solid' },
    });
    expect(propChange(fundo, 'fillColor', '#abc')).toEqual({
      fill: { type: 'solid', color: '#AABBCC' },
    });
    expect(propChange(fundo, 'fillColor', 'azul')).toBeNull();
    expect(propChange(fundo, 'fillType', 'none')).toEqual({ fill: { type: 'none' } });
  });

  it('X7: ligar o preenchimento usa a cor do traço; já ligado, fica como está', () => {
    const vazio = structuredClone(catalogoSimplesExample);
    const fundo = vazio.pages[0].frames[1];
    if (fundo.type === 'shape') {
      fundo.fill = { type: 'none' };
      fundo.stroke.color = '#E63946';
    }
    expect(propChange(frame(FUNDO, vazio), 'fillType', 'solid')).toEqual({
      fill: { type: 'solid', color: '#E63946' },
    });
    expect(propChange(frame(FUNDO), 'fillType', 'solid')).toEqual({
      fill: { type: 'solid', color: '#1D3557' },
    });
  });
});

describe('commitProp', () => {
  it('X8: grava UMA entrada; igual, recusado ou inválido para o .editx não grava', () => {
    const stores = open();
    expect(commitProp(stores, NOME, 'textStyle', 'preco-destaque')).toBe(true);
    expect(now(stores, NOME)).toMatchObject({ textStyle: 'preco-destaque' });
    expect(commitProp(stores, NOME, 'textStyle', 'preco-destaque')).toBe(false); // igual
    expect(commitProp(stores, NOME, 'textStyle', 'nao-existe')).toBe(false); // validador
    expect(commitProp(stores, FOTO, 'fit', 'esticar')).toBe(false); // fora da lista
    expect(commitProp(stores, FOTO, 'borderRadius', 'x')).toBe(false); // recusado
    expect(commitProp(stores, 'nao-existe', 'fit', 'cover')).toBe(false);
    expect(stores.history.getState().past).toHaveLength(1);
    stores.document.getState().undo();
    expect(now(stores, NOME)).toMatchObject({ textStyle: 'titulo-produto' });
  });

  it('X9: grava no frame de quando o campo ganhou o foco, mesmo com outra seleção agora', () => {
    const stores = open();
    stores.selection.getState().select([FOTO]);
    stores.selection.getState().select([PRECO]);
    expect(commitProp(stores, FOTO, 'borderRadius', '8')).toBe(true);
    expect(now(stores, FOTO)).toMatchObject({ borderRadius: 8 });
    expect(now(stores, PRECO)).toEqual(frame(PRECO));
  });
});

describe('formato da coluna', () => {
  it('X10: muda a coluna numa entrada de desfazer, e nada no frame; igual não grava', () => {
    const stores = open();
    const format = () =>
      stores.document.getState().template.csvMapping.columns.find((c) => c.csvName === 'nome')
        ?.format;
    expect(commitColumnFormat(stores, 'nome', 'currency:BRL')).toBe(true);
    expect(format()).toBe('currency:BRL');
    expect(now(stores, NOME)).toEqual(frame(NOME));
    expect(commitColumnFormat(stores, 'nome', 'currency:BRL')).toBe(false);
    expect(commitColumnFormat(stores, 'nao-existe', 'uppercase')).toBe(false);
    expect(stores.history.getState().past).toHaveLength(1);
    stores.document.getState().undo();
    expect(format()).toBeNull();
    for (const option of COLUMN_FORMATS) commitColumnFormat(stores, 'nome', option); // todos válidos
    expect(format()).toBe('lowercase');
  });

  it('X11: não se escolhe em texto fixo nem em coluna fora do mapeamento', () => {
    const source = (id: string, template?: EditxTemplate) => {
      const shown = section(id, template);
      return shown.type === 'shape' ? null : shown.source;
    };
    expect(source(NOME)).toHaveProperty('format', null);
    expect(source(TITULO)).not.toHaveProperty('format');
    expect(source(FOTO)).not.toHaveProperty('format');
    const template = structuredClone(catalogoSimplesExample);
    template.csvMapping.columns = [];
    expect(source(NOME, template)).not.toHaveProperty('format');
  });
});
