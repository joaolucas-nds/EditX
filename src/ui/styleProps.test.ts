import { describe, expect, it } from 'vitest';
import { createEditorStores } from '../store/documentStore';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import {
  commitStyle,
  commitStyleName,
  createStyleFrom,
  inheritStyleProp,
  removeStyleFrom,
  styleList,
  styleState,
  styleUsage,
  styleValue,
} from './styleProps';

const TITULO = 'titulo-produto';
const PRECO = 'preco-destaque'; // herda de TITULO: tem peso, tamanho e cor próprios
const open = () => createEditorStores(catalogoSimplesExample);
type Stores = ReturnType<typeof open>;
const now = (stores: Stores) => stores.document.getState().template;
const values = (stores: Stores, name: string) => styleState(now(stores), name)?.values;
const past = (stores: Stores) => stores.history.getState().past.length;

describe('styleState', () => {
  it('AS1: a lista segue a ordem do documento, com o tamanho, a cor e quantos textos usam', () => {
    expect(styleList(catalogoSimplesExample)).toEqual([
      { name: TITULO, fontSize: 14, color: '#1D3557', texts: 1, pages: 1 },
      { name: PRECO, fontSize: 22, color: '#E63946', texts: 1, pages: 1 },
      { name: 'titulo-capa', fontSize: 32, color: '#FFFFFF', texts: 1, pages: 1 },
    ]);
  });

  it('AS2: o uso conta todas as páginas, e também o texto escondido', () => {
    const template = structuredClone(catalogoSimplesExample);
    const frame = template.pages[1].frames[0];
    template.pages[0].frames.push({ ...structuredClone(frame), id: 'outro', visible: false });
    template.pages[1].frames.push({ ...structuredClone(frame), id: 'mais-um' });
    expect(styleUsage(template, TITULO)).toEqual({ texts: 3, pages: 2 });
    expect(styleUsage(template, 'ninguem')).toEqual({ texts: 0, pages: 0 });
  });

  it('AS3: o derivado diz de quem herda e o que é só dele; o pai diz quem muda junto', () => {
    const preco = styleState(catalogoSimplesExample, PRECO);
    expect(preco?.parent).toBe(TITULO);
    expect([...(preco?.own ?? [])].sort()).toEqual(['color', 'fontSize', 'fontWeight']);
    expect(preco?.values).toMatchObject({ fontSize: 22, transform: 'uppercase' });
    expect(preco?.weights).toEqual([400, 600, 700, 800]);
    expect(styleState(catalogoSimplesExample, TITULO)).toMatchObject({
      parent: null,
      dependents: [PRECO],
    });
    expect(styleState(catalogoSimplesExample, 'nao-existe')).toBeNull();
  });
});

describe('styleValue', () => {
  it('AS4: números com vírgula; zero, negativo e texto são recusados', () => {
    expect(styleValue('fontSize', '22,5')).toBe(22.5);
    expect(styleValue('fontSize', '0')).toBeNull();
    expect(styleValue('fontSize', '-3')).toBeNull();
    expect(styleValue('lineHeight', '1,25')).toBe(1.25);
    expect(styleValue('lineHeight', 'x')).toBeNull();
    expect(styleValue('fontWeight', '800')).toBe(800);
  });

  it('AS5: o espaço entre letras se digita em % e se guarda em em; pode ser negativo', () => {
    expect(styleValue('letterSpacing', '5')).toBe(0.05);
    expect(styleValue('letterSpacing', '-2,5')).toBe(-0.025);
    expect(styleValue('letterSpacing', '0')).toBe(0);
  });

  it('AS6: cor normalizada; opção fora da lista é recusada', () => {
    expect(styleValue('color', 'abc')).toBe('#AABBCC');
    expect(styleValue('color', 'azul')).toBeNull();
    expect(styleValue('align', 'center')).toBe('center');
    expect(styleValue('align', 'justify')).toBeNull();
    expect(styleValue('verticalAlign', 'bottom')).toBe('bottom');
    expect(styleValue('transform', 'grande')).toBeNull();
  });
});

describe('commitStyle', () => {
  it('AS7: muda o estilo numa entrada de desfazer; o derivado segue só no que não tem de próprio', () => {
    const stores = open();
    expect(commitStyle(stores, TITULO, 'transform', 'none')).toBe(true);
    expect(values(stores, PRECO)?.transform).toBe('none');
    expect(commitStyle(stores, TITULO, 'fontSize', '30')).toBe(true);
    expect(values(stores, TITULO)?.fontSize).toBe(30);
    expect(values(stores, PRECO)?.fontSize).toBe(22);
    expect(past(stores)).toBe(2);
    stores.document.getState().undo();
    expect(values(stores, TITULO)?.fontSize).toBe(14);
    // Os frames não mudam: guardam só o nome do estilo.
    expect(now(stores).pages).toEqual(catalogoSimplesExample.pages);
  });

  it('AS8: igual ao que vale, recusado, ou estilo que não existe: nada muda', () => {
    const stores = open();
    expect(commitStyle(stores, TITULO, 'fontSize', '14')).toBe(false);
    // Igual ao herdado: não vira valor próprio, senão deixaria de seguir o pai sem ninguém pedir.
    expect(commitStyle(stores, PRECO, 'align', 'left')).toBe(false);
    expect(commitStyle(stores, TITULO, 'fontSize', 'grande')).toBe(false);
    expect(commitStyle(stores, 'nao-existe', 'fontSize', '10')).toBe(false);
    expect(past(stores)).toBe(0);
  });

  it('AS9: devolver ao pai volta a seguir o valor dele; no estilo sem pai não faz nada', () => {
    const stores = open();
    expect(inheritStyleProp(stores, PRECO, 'color')).toBe(true);
    expect(values(stores, PRECO)?.color).toBe('#1D3557');
    commitStyle(stores, TITULO, 'color', '#00FF00');
    expect(values(stores, PRECO)?.color).toBe('#00FF00');
    expect(inheritStyleProp(stores, PRECO, 'color')).toBe(false); // já é do pai
    expect(inheritStyleProp(stores, TITULO, 'color')).toBe(false);
    expect(past(stores)).toBe(2);
  });
});

describe('criar, renomear e apagar', () => {
  const styleOf = (stores: Stores, frameId: string) => {
    const frame = now(stores)
      .pages.flatMap((page) => page.frames)
      .find((candidate) => candidate.id === frameId);
    return frame?.type === 'text' ? frame.textStyle : undefined;
  };
  const NOME = 'frame-nome-produto';
  const FRAME_PRECO = 'frame-preco-produto';

  it('AS10: criar usa os textos selecionados que tinham o estilo, numa entrada', () => {
    const stores = open();
    stores.selection.getState().select([NOME, FRAME_PRECO]);
    expect(createStyleFrom(stores, PRECO)).toBe(`${PRECO} 2`);
    expect(styleOf(stores, FRAME_PRECO)).toBe(`${PRECO} 2`);
    expect(styleOf(stores, NOME)).toBe(TITULO); // selecionado, mas com outro estilo
    expect(values(stores, `${PRECO} 2`)).toEqual(values(stores, PRECO));
    expect(past(stores)).toBe(1);
    stores.selection.getState().clear();
    createStyleFrom(stores, TITULO);
    expect(styleOf(stores, NOME)).toBe(TITULO);
  });

  it('AS11: renomear devolve o nome que ficou, ou o motivo da recusa sem mudar nada', () => {
    const stores = open();
    expect(commitStyleName(stores, PRECO, '  oferta ')).toEqual({ name: 'oferta' });
    expect(styleOf(stores, FRAME_PRECO)).toBe('oferta');
    expect(commitStyleName(stores, 'oferta', 'oferta')).toEqual({ name: 'oferta' });
    expect(commitStyleName(stores, 'oferta', 'Título-Produto')).toEqual({ problem: 'taken' });
    expect(commitStyleName(stores, 'oferta', 'Oferta')).toEqual({ name: 'Oferta' }); // só a caixa: é ele mesmo
    expect(past(stores)).toBe(2);
    stores.document.getState().undo();
    stores.document.getState().undo();
    expect(now(stores)).toEqual(catalogoSimplesExample);
  });

  it('AS12: apagar em uso pede um substituto que exista; sem uso, não; o último não se apaga', () => {
    const stores = open();
    expect(removeStyleFrom(stores, TITULO, null)).toBe(false);
    expect(removeStyleFrom(stores, TITULO, TITULO)).toBe(false);
    expect(removeStyleFrom(stores, TITULO, 'nao-existe')).toBe(false);
    expect(removeStyleFrom(stores, TITULO, 'titulo-capa')).toBe(true);
    expect(styleOf(stores, NOME)).toBe('titulo-capa');
    expect(past(stores)).toBe(1);
    expect(removeStyleFrom(stores, PRECO, 'titulo-capa')).toBe(true);
    expect(styleState(now(stores), 'titulo-capa')?.others).toEqual([]);
    expect(removeStyleFrom(stores, 'titulo-capa', null)).toBe(false);
    // Nem sem uso: um documento sem estilo não aceita texto.
    const only = structuredClone(now(stores));
    for (const page of only.pages) page.frames = [];
    expect(removeStyleFrom(createEditorStores(only), 'titulo-capa', null)).toBe(false);
    stores.document.getState().undo();
    stores.document.getState().undo();
    expect(now(stores)).toEqual(catalogoSimplesExample);
    const spare = createStyleFrom(stores, PRECO);
    expect(removeStyleFrom(stores, spare, null)).toBe(true);
  });
});
