/**
 * OutputName.ts
 *
 * O nome dos arquivos gerados, PURO (DEC-032): o padrão do template (`outputNaming`, «{nome}-{preco}») com os valores da
 * linha já formatados, sem o que o Windows recusa num nome de arquivo.
 */

import { formatCell } from '../csv/CellFormat';
import type { CsvTable } from '../csv/CsvParser';
import type { EditxTemplate, Page } from '../template/TemplateSchema';

/** Sobra para a pasta, a extensão e um número de repetido dentro dos 260 caracteres de um caminho do Windows. */
const MAX_LENGTH = 100;

/** Nomes que o Windows reserva, com ou sem extensão. */
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i;

/** O texto como nome de arquivo, sem extensão; pode sair vazio. */
export function safeFileName(text: string): string {
  const clean = text
    .replace(/[/\\|:]/g, '-') // separam coisas («1/2 kg»): viram traço em vez de juntar as duas
    .replace(/[<>"?*\p{Cc}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Por caractere, não por unidade UTF-16: cortar um emoji ao meio deixaria o nome inválido. O fim não pode ser ponto.
  const short = [...clean]
    .slice(0, MAX_LENGTH)
    .join('')
    .replace(/[. ]+$/, '');
  return RESERVED.test(short) ? `_${short}` : short;
}

const hasDataFrame = (page: Page): boolean =>
  page.frames.some((frame) => frame.type !== 'shape' && frame.role === 'data');

/** As páginas que se repetem a cada linha: as marcadas (`isDataPage`) ou, sem nenhuma marcada, as que têm frame de dados. */
export function dataPages(template: EditxTemplate): Page[] {
  const marked = template.pages.filter((page) => page.isDataPage === true);
  return marked.length > 0 ? marked : template.pages.filter(hasDataFrame);
}

/** O nome do arquivo da linha `index`, sem extensão: o padrão preenchido; coluna que o CSV não tem some. */
function rowName(template: EditxTemplate, table: CsvTable, index: number): string {
  const { outputNaming, columns } = template.csvMapping;
  const filled = outputNaming.replace(/\{([^{}]+)\}/g, (_, name: string) => {
    const column = table.headers.indexOf(name);
    if (column === -1) return '';
    const format = columns.find((candidate) => candidate.csvName === name)?.format ?? null;
    return formatCell(table.rows[index][column], format);
  });
  // Coluna vazia deixa o separador do padrão sobrando na ponta: «Coca-».
  return safeFileName(filled).replace(/^[-_ ]+|[-_ ]+$/g, '');
}

/**
 * O nome do arquivo de uma página, sem extensão. Página que se repete, com uma linha do CSV: o padrão do template (e o nome
 * da página, se mais de uma se repete); padrão que dá em nada: o número da linha no Excel. Página fixa, ou sem CSV: o nome da
 * página.
 *
 * @param data - a linha mostrada, ou `null` sem dados
 */
export function pageFileName(
  template: EditxTemplate,
  page: Page,
  data: { table: CsvTable; row: number } | null,
): string {
  const label = safeFileName(page.label) || safeFileName(page.id) || 'pagina';
  const repeated = dataPages(template);
  if (data === null || data.table.rows[data.row] === undefined || !repeated.includes(page)) {
    return label;
  }
  const name = rowName(template, data.table, data.row) || `linha ${data.table.lines[data.row]}`;
  return repeated.length > 1 ? `${name} - ${label}` : name;
}
