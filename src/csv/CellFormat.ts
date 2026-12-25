/**
 * CellFormat.ts
 *
 * O valor de uma célula do CSV como o frame o mostra (DEC-031), PURO: lê número e data como se escrevem no Brasil e
 * aplica o formato da coluna (`ColumnDef.format`). O que não se lê NÃO vira outro número: sai como está escrito, e
 * `unreadableCells` conta esses casos para o usuário ver antes de gerar.
 */

import type { ColumnFormat, EditxTemplate } from '../template/TemplateSchema';
import { usedColumns } from './ColumnMapper';
import type { CsvTable } from './CsvParser';

/** `1.234`, `12.345.678,9`: ponto de três em três é milhar. Não começa por zero: `0.500` é meio, não quinhentos. */
const THOUSANDS = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/;
/** `5,99`, `5`, `5.99`: um separador só, e ele é o decimal. */
const PLAIN = /^\d+([.,]\d+)?$/;

/**
 * Lê um preço em pt-BR: vírgula é decimal, ponto de três em três dígitos é milhar, `R$` e espaços são ignorados.
 *
 * @returns o número, ou `null` se o texto não é um (`consulte`, `1,234.56`).
 */
export function parsePrice(text: string): number | null {
  // `\s` inclui o espaço que não quebra, que o Excel e o Intl põem depois do R$.
  const clean = text.replace(/R\$/i, '').replace(/\s/g, '');
  const negative = clean.startsWith('-');
  const digits = negative ? clean.slice(1) : clean;
  let value: number;
  if (THOUSANDS.test(digits)) value = Number(digits.replaceAll('.', '').replace(',', '.'));
  else if (PLAIN.test(digits)) value = Number(digits.replace(',', '.'));
  else return null;
  return negative ? -value : value;
}

/** Uma data, sem hora nem fuso. */
interface DateParts {
  year: number;
  month: number;
  day: number;
}

/** Lê `31/12/2026`, `31/12/26` ou `2026-12-31` (com ou sem hora depois); `null` se não é uma data que existe. */
function parseDate(text: string): DateParts | null {
  const clean = text.trim();
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(\s.*)?$/.exec(clean);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})([T\s].*)?$/.exec(clean);
  let parts: DateParts;
  if (iso !== null) parts = { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
  else if (br !== null) {
    const year = Number(br[3]);
    parts = { year: year < 100 ? 2000 + year : year, month: Number(br[2]), day: Number(br[1]) };
  } else return null;
  // O `Date` aceita 31/02 e anda para março: se ele mudou o dia ou o mês, a data não existe.
  const check = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const exists = check.getUTCMonth() === parts.month - 1 && check.getUTCDate() === parts.day;
  return exists ? parts : null;
}

/** Um `Intl.NumberFormat` por moeda: criar um a cada célula pesaria no lote. `null` = código de moeda inválido. */
const currencies = new Map<string, Intl.NumberFormat | null>();

function currencyFormat(currency: string): Intl.NumberFormat | null {
  let format = currencies.get(currency);
  if (format === undefined) {
    try {
      format = new Intl.NumberFormat('pt-BR', { style: 'currency', currency });
    } catch {
      format = null;
    }
    currencies.set(currency, format);
  }
  return format;
}

/** O valor formatado, ou `null` se o formato pede um número ou uma data e o valor não é. Vazio segue vazio. */
function tryFormat(value: string, format: ColumnFormat): string | null {
  if (format === null || value.trim() === '') return value;
  if (format === 'uppercase') return value.toLocaleUpperCase('pt-BR');
  if (format === 'lowercase') return value.toLocaleLowerCase('pt-BR');
  const parameter = format.slice(format.indexOf(':') + 1);
  if (format.startsWith('currency:')) {
    const price = parsePrice(value);
    return price === null ? null : (currencyFormat(parameter)?.format(price) ?? null);
  }
  const date = parseDate(value);
  if (date === null) return null;
  const pad = (n: number, size: number): string => String(n).padStart(size, '0');
  return parameter.replace(/YYYY|YY|MM|DD/g, (token) => {
    if (token === 'YYYY') return pad(date.year, 4);
    if (token === 'YY') return pad(date.year % 100, 2);
    return pad(token === 'MM' ? date.month : date.day, 2);
  });
}

/** O valor como o frame o mostra; o que não se lê no formato da coluna sai como está escrito. */
export function formatCell(value: string, format: ColumnFormat): string {
  return tryFormat(value, format) ?? value;
}

/** Uma coluna com valores que não se leem no formato dela. */
export interface UnreadableColumn {
  csvName: string;
  label: string;
  /** Os números das linhas no Excel. */
  lines: number[];
}

/** As colunas que algum frame usa com valores que saem sem formatar — «consulte» numa coluna de preço. */
export function unreadableCells(template: EditxTemplate, table: CsvTable): UnreadableColumn[] {
  const used = usedColumns(template);
  return template.csvMapping.columns.flatMap(({ csvName, label, format }) => {
    const column = table.headers.indexOf(csvName);
    if (format === null || column === -1 || !used.includes(csvName)) return [];
    const lines = table.lines.filter(
      (_, index) => tryFormat(table.rows[index][column], format) === null,
    );
    return lines.length === 0 ? [] : [{ csvName, label, lines }];
  });
}
