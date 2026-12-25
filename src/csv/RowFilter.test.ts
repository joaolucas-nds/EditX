import { describe, expect, it } from 'vitest';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { FilterOperator } from '../template/TemplateSchema';
import type { CsvTable } from './CsvParser';
import { selectRows } from './RowFilter';

const csv = (headers: string[], ...rows: string[][]): CsvTable => ({
  headers,
  rows,
  lines: rows.map((_, index) => index + 2),
  overflowing: [],
});

/** As linhas que passam por `coluna operador valor`, para estes valores da coluna. */
function pass(operator: FilterOperator, value: string, values: string[]): string[] {
  const template = structuredClone(catalogoSimplesExample);
  template.csvMapping.skipRowsWhere = { column: 'x', operator, value };
  const table = csv(['x', 'nome'], ...values.map((cell) => [cell, 'n']));
  return selectRows(template, table).rows.map((row) => values[row]);
}

describe('selectRows', () => {
  it('AL1: o filtro GERA as linhas que casam, sem diferenciar maiúsculas, acentos e espaços', () => {
    expect(pass('equals', 'sim', ['sim', 'não', ' SIM ', '', 'simples'])).toEqual(['sim', ' SIM ']);
    expect(pass('not-equals', 'nao', ['sim', 'Não', ''])).toEqual(['sim', '']);
    expect(pass('contains', 'pao', ['Pão francês', 'bolo'])).toEqual(['Pão francês']);
  });

  it('AL2: maior e menor comparam preços em pt-BR; o que não é número não casa', () => {
    const prices = ['9,90', '1.234,56', '10', 'consulte', ''];
    expect(pass('greater-than', '10', prices)).toEqual(['1.234,56']);
    expect(pass('less-than', 'R$ 10,00', prices)).toEqual(['9,90']);
  });

  it('AL3: coluna do filtro que o CSV não tem: nenhuma linha some, e isso é dito', () => {
    const result = selectRows(catalogoSimplesExample, csv(['nome'], ['A'], ['B']));
    expect(result).toEqual({ rows: [0, 1], filter: null, missingColumn: 'ativo' });
  });

  it('AL4: linha que não preenche nenhum frame fica de fora, se o template pede; sem filtro, todas', () => {
    const template = structuredClone(catalogoSimplesExample);
    delete template.csvMapping.skipRowsWhere;
    const table = csv(['nome', 'ativo'], ['A', ''], [' ', 'sim']);
    expect(selectRows(template, table)).toEqual({ rows: [0], filter: null, missingColumn: null });
    template.csvMapping.skipEmptyRows = false;
    expect(selectRows(template, table).rows).toEqual([0, 1]);
  });
});
