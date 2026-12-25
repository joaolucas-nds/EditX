/**
 * RowFilter.ts
 *
 * Quais linhas do CSV entram no lote (DEC-032), PURO. O `skipRowsWhere` do template gera SÓ as linhas que casam, apesar do
 * nome («skip» = pular): foi assim que ele sempre foi documentado, e trocar o nome recusaria os `.editx` que existem.
 */

import type { EditxTemplate, SkipRowsWhereFilter } from '../template/TemplateSchema';
import { parsePrice } from './CellFormat';
import { columnKey, usedColumns } from './ColumnMapper';
import type { CsvTable } from './CsvParser';

/**
 * O valor casa com o filtro? Texto se compara como os nomes de coluna: «Sim», «SIM » e `sim` são o mesmo. Maior e menor
 * comparam preços em pt-BR; o que não é número não casa com nenhum dos dois.
 */
function matches(value: string, { operator, value: wanted }: SkipRowsWhereFilter): boolean {
  switch (operator) {
    case 'equals':
      return columnKey(value) === columnKey(wanted);
    case 'not-equals':
      return columnKey(value) !== columnKey(wanted);
    case 'contains':
      return columnKey(value).includes(columnKey(wanted));
    case 'greater-than':
    case 'less-than': {
      const [left, right] = [parsePrice(value), parsePrice(wanted)];
      if (left === null || right === null) return false;
      return operator === 'greater-than' ? left > right : left < right;
    }
  }
}

/** As linhas que entram no lote. */
export interface RowSelection {
  /** Posições em `table.rows`, na ordem do arquivo. */
  rows: number[];
  /** O filtro aplicado, ou `null`: o template não tem um, ou a coluna dele não está no CSV. */
  filter: SkipRowsWhereFilter | null;
  /**
   * A coluna do filtro que o CSV não tem. Aí nenhuma linha é filtrada — não gerar nada deixaria o usuário sem saída, porque
   * a tela ainda não edita o filtro —, e a tela avisa ANTES de gerar.
   */
  missingColumn: string | null;
}

/** Escolhe as linhas: as que casam com o filtro e, com `skipEmptyRows`, as que preenchem algum frame. */
export function selectRows(template: EditxTemplate, table: CsvTable): RowSelection {
  const { skipRowsWhere, skipEmptyRows } = template.csvMapping;
  const column = skipRowsWhere === undefined ? -1 : table.headers.indexOf(skipRowsWhere.column);
  const filter = skipRowsWhere !== undefined && column !== -1 ? skipRowsWhere : null;
  const used = usedColumns(template)
    .map((name) => table.headers.indexOf(name))
    .filter((index) => index !== -1);
  const rows = table.rows.flatMap((row, index) => {
    if (filter !== null && !matches(row[column], filter)) return [];
    if (skipEmptyRows && used.every((cell) => row[cell].trim() === '')) return [];
    return [index];
  });
  return {
    rows,
    filter,
    missingColumn: skipRowsWhere !== undefined && column === -1 ? skipRowsWhere.column : null,
  };
}
