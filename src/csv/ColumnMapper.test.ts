import { describe, expect, it } from 'vitest';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { EditxTemplate } from '../template/TemplateSchema';
import { validateTemplate } from '../template/TemplateValidator';
import type { Frame } from '../types/frame.types';
import { applyCsv, columnKey, linkColumn, missingColumns } from './ColumnMapper';
import type { CsvTable } from './CsvParser';

const copy = (): EditxTemplate => structuredClone(catalogoSimplesExample);

const csv = (headers: string[], ...rows: string[][]): CsvTable => ({
  headers,
  rows,
  lines: rows.map((_, index) => index + 2),
  overflowing: [],
});

/** A coluna que o frame usa. */
function columnOf(template: EditxTemplate, frameId: string): string | undefined {
  const frame: Frame | undefined = template.pages
    .flatMap((page) => page.frames)
    .find((candidate) => candidate.id === frameId);
  return frame !== undefined && frame.type !== 'shape' && frame.role === 'data'
    ? frame.csvColumn
    : undefined;
}

const names = (template: EditxTemplate) => template.csvMapping.columns.map((c) => c.csvName);

const PRECO = 'frame-preco-produto';
const NOME = 'frame-nome-produto';

describe('columnKey', () => {
  it('AC1: ignora maiúsculas, acentos e espaços das pontas — e só isso', () => {
    expect(columnKey(' Preço ')).toBe(columnKey('preco'));
    expect(columnKey('AÇÃO')).toBe('acao');
    expect(columnKey('arquivo imagem')).not.toBe(columnKey('arquivo_imagem'));
  });
});

describe('applyCsv', () => {
  it('AC2: com as colunas de antes, só o nome do arquivo muda', () => {
    const template = copy();
    applyCsv(template, 'loja.csv', csv(['ativo', 'nome', 'preco', 'arquivo_imagem']));
    const expected = copy();
    expected.csvMapping.sourceFile = 'loja.csv';
    expect(template).toEqual(expected);
  });

  it('AC3: «Preço» liga em preco — frame, definição, nome dos arquivos e filtro vão juntos', () => {
    const template = copy();
    applyCsv(template, 'loja.csv', csv(['NOME', 'Preço', 'arquivo_imagem', 'Ativo']));
    expect(columnOf(template, PRECO)).toBe('Preço');
    expect(columnOf(template, NOME)).toBe('NOME');
    expect(template.csvMapping.columns[1]).toEqual({
      csvName: 'Preço',
      label: 'Preço',
      type: 'text',
      format: 'currency:BRL',
    });
    expect(names(template)).toEqual(['NOME', 'Preço', 'arquivo_imagem', 'Ativo']);
    expect(template.csvMapping.outputNaming).toBe('{NOME}-{Preço}');
    expect(template.csvMapping.skipRowsWhere?.column).toBe('Ativo');
    expect(validateTemplate(template).ok).toBe(true);
  });

  it('AC4: com dois candidatos não liga nenhum, e a coluna aparece como faltando', () => {
    const template = copy();
    const table = csv(['nome', 'Preço', 'PRECO', 'arquivo_imagem', 'ativo']);
    applyCsv(template, 'loja.csv', table);
    expect(columnOf(template, PRECO)).toBe('preco');
    expect(missingColumns(template, table.headers)).toEqual(['preco']);
  });

  it('AC5: coluna nova entra na lista; é imagem se a maioria dos valores é arquivo de imagem', () => {
    const template = copy();
    applyCsv(
      template,
      'loja.csv',
      csv(
        ['nome', 'preco', 'arquivo_imagem', 'ativo', 'selo', 'marca', 'vazia'],
        ['', '', '', '', 'selo-a.PNG', 'Coca', ''],
        ['', '', '', '', 'b.jpg ', 'x.png', ''],
        ['', '', '', '', 'sem selo', 'Ambev', ''],
      ),
    );
    expect(template.csvMapping.columns.slice(4)).toEqual([
      { csvName: 'selo', label: 'selo', type: 'image', format: null },
      { csvName: 'marca', label: 'marca', type: 'text', format: null },
      { csvName: 'vazia', label: 'vazia', type: 'text', format: null },
    ]);
  });
});

describe('missingColumns', () => {
  it('AC6: só as que algum frame usa — coluna sem frame não incomoda', () => {
    expect(missingColumns(copy(), ['nome', 'arquivo_imagem'])).toEqual(['preco']);
  });
});

describe('linkColumn', () => {
  it('AC7: a coluna nova recebe a definição da que faltava, sem ficar repetida', () => {
    const template = copy();
    applyCsv(template, 'loja.csv', csv(['nome', 'valor', 'arquivo_imagem', 'ativo']));
    expect(names(template)).toContain('valor');
    linkColumn(template, 'preco', 'valor');
    expect(columnOf(template, PRECO)).toBe('valor');
    expect(names(template)).toEqual(['nome', 'valor', 'arquivo_imagem', 'ativo']);
    expect(template.csvMapping.columns[1]).toMatchObject({
      label: 'Preço',
      format: 'currency:BRL',
    });
    expect(template.csvMapping.outputNaming).toBe('{nome}-{valor}');
  });

  it('AC8: ligar a uma coluna que outro frame já usa mantém a definição dela', () => {
    const template = copy();
    linkColumn(template, 'preco', 'nome');
    expect(columnOf(template, PRECO)).toBe('nome');
    expect(names(template)).toEqual(['nome', 'arquivo_imagem', 'ativo']);
    expect(template.csvMapping.columns[0].format).toBeNull();
  });
});
