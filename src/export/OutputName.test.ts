import { describe, expect, it } from 'vitest';
import type { CsvTable } from '../csv/CsvParser';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { dataPages, pageFileName, safeFileName } from './OutputName';

const copy = () => structuredClone(catalogoSimplesExample);

const table: CsvTable = {
  headers: ['nome', 'preco'],
  rows: [
    ['Refrigerante 1/2 L: "light"', '1299,9'],
    [' ', ''],
  ],
  lines: [2, 7],
  overflowing: [],
};

describe('safeFileName', () => {
  it('AI1: tira o que o Windows recusa, sem juntar as palavras; acento e cifrão ficam', () => {
    expect(safeFileName('Pão 1/2 kg: R$\u00a05,00 <novo>?*"|')).toBe('Pão 1-2 kg- R$ 5,00 novo-');
    expect(safeFileName('  linha 1\n linha 2\t. . ')).toBe('linha 1 linha 2');
    expect(safeFileName(' ?* ')).toBe('');
  });

  it('AI2: nome reservado ganha um sublinhado; nome longo é cortado sem partir um emoji', () => {
    expect(safeFileName('CON')).toBe('_CON');
    expect(safeFileName('lpt1.txt')).toBe('_lpt1.txt');
    expect(safeFileName('Conserva')).toBe('Conserva');
    const long = safeFileName('🍞'.repeat(150));
    expect([...long]).toHaveLength(100);
    expect(() => encodeURIComponent(long)).not.toThrow(); // lança com meio emoji
  });
});

describe('dataPages', () => {
  it('AI3: as marcadas; sem nenhuma marcada, as que têm frame de dados', () => {
    const template = copy();
    expect(dataPages(template).map((page) => page.id)).toEqual(['page-produto']);
    template.pages[0].isDataPage = true;
    delete template.pages[1].isDataPage;
    expect(dataPages(template).map((page) => page.id)).toEqual(['page-capa']);
    delete template.pages[0].isDataPage;
    expect(dataPages(template).map((page) => page.id)).toEqual(['page-produto']);
  });
});

describe('pageFileName', () => {
  it('AI4: página de dados usa o padrão com os valores formatados; a fixa, o nome dela', () => {
    const template = copy();
    const [cover, product] = template.pages;
    expect(pageFileName(template, product, { table, row: 0 })).toBe(
      'Refrigerante 1-2 L- light-R$ 1.299,90',
    );
    expect(pageFileName(template, cover, { table, row: 0 })).toBe('Capa');
    expect(pageFileName(template, product, null)).toBe('Produto');
  });

  it('AI5: padrão que dá em nada vira o número da linha no Excel; coluna desconhecida some', () => {
    const template = copy();
    template.csvMapping.outputNaming = '{nome}{ean}';
    const product = template.pages[1];
    expect(pageFileName(template, product, { table, row: 1 })).toBe('linha 7');
    expect(pageFileName(template, product, { table, row: 0 })).toBe('Refrigerante 1-2 L- light');
    // O separador do padrão não sobra na ponta quando a coluna está vazia.
    template.csvMapping.outputNaming = '{ean}-{nome}_{ean}';
    expect(pageFileName(template, product, { table, row: 0 })).toBe('Refrigerante 1-2 L- light');
    expect(pageFileName(template, product, { table, row: 1 })).toBe('linha 7');
  });

  it('AI6: com duas páginas de dados, o nome da página distingue os arquivos', () => {
    const template = copy();
    template.csvMapping.outputNaming = '{nome}';
    template.pages[0].isDataPage = true;
    expect(pageFileName(template, template.pages[0], { table, row: 1 })).toBe('linha 7 - Capa');
    template.pages[0].label = '?';
    expect(pageFileName(template, template.pages[0], { table, row: 1 })).toBe(
      'linha 7 - page-capa',
    );
  });
});
