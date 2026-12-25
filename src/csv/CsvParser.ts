/**
 * CsvParser.ts
 *
 * Os bytes de um `.csv` viram uma tabela (DEC-031), PURO, testável em Node. Feito para o que o Excel em português salva:
 * separador `;` (o do Windows, não a vírgula), Windows-1252 ou UTF-8 com BOM, colunas e linhas vazias sobrando no fim.
 * Problema que faria um produto sair errado sem aviso (aspas abertas, nome de coluna repetido) recusa o arquivo.
 */

import Papa from 'papaparse';

/** Um CSV lido. */
export interface CsvTable {
  /** Os nomes das colunas, sem espaço nas pontas; nenhum vazio, nenhum repetido. */
  headers: string[];
  /** As linhas de dados, sem as vazias; cada uma com exatamente `headers.length` valores, como estão no arquivo. */
  rows: string[][];
  /** O número que o Excel mostra para cada linha de `rows` (o cabeçalho é a 1). */
  lines: number[];
  /**
   * Linhas com valor além da última coluna, pelo número do Excel: costuma ser o separador
   * dentro de um valor sem aspas, e aí os valores da linha estão fora do lugar.
   */
  overflowing: number[];
}

/** Por que o CSV foi recusado. */
export type CsvProblem =
  /** Sem cabeçalho: arquivo vazio. */
  | { kind: 'empty' }
  /** A coluna (1 = a primeira) tem valores, mas não tem nome. */
  | { kind: 'unnamed-column'; column: number }
  | { kind: 'duplicate-column'; name: string }
  /** Aspas abertas e não fechadas, ou texto depois de fechá-las; `row` como no Excel. */
  | { kind: 'quotes'; row: number };

export type CsvResult = { ok: true; table: CsvTable } | { ok: false; problem: CsvProblem };

/** Os separadores procurados no cabeçalho. */
const DELIMITERS = [';', ',', '\t', '|'];

/**
 * O texto do arquivo. UTF-8 em modo estrito primeiro: um arquivo Windows-1252 com acento o quebra, e aí se sabe; o
 * contrário (UTF-8 lido como Windows-1252) não acusa nada e troca os acentos. O BOM sai na decodificação.
 */
export function decodeCsv(bytes: ArrayBuffer): string {
  const head = new Uint8Array(bytes.slice(0, 2));
  if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/**
 * O separador mais frequente no CABEÇALHO, fora de aspas. As linhas de dados não contam: preço com vírgula e nome com
 * vírgulas enganam a contagem (medido na análise da DEC-031).
 *
 * @param preferred - o do template: vence o empate, e vale quando o cabeçalho tem uma coluna só
 */
function detectDelimiter(text: string, preferred: string): string {
  const counts = new Map<string, number>();
  let quoted = false;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === '\n' || char === '\r')) break;
    else if (!quoted && DELIMITERS.includes(char)) counts.set(char, (counts.get(char) ?? 0) + 1);
  }
  let best = DELIMITERS.includes(preferred) ? preferred : DELIMITERS[0];
  for (const [char, count] of counts) if (count > (counts.get(best) ?? 0)) best = char;
  return best;
}

const isBlank = (value: string): boolean => value.trim() === '';

/**
 * Lê o texto de um CSV. A primeira linha é sempre o cabeçalho.
 *
 * @param text - o conteúdo, já decodificado (`decodeCsv`)
 * @param preferredDelimiter - o `csvMapping.delimiter` do template; só desempata
 */
export function parseCsv(text: string, preferredDelimiter: string): CsvResult {
  // `sep=;` é uma instrução para o Excel, que não a mostra como linha; diz o separador com todas as letras.
  const directive = /^sep=(.)\r?\n/i.exec(text);
  const body = directive === null ? text : text.slice(directive[0].length);
  const delimiter = directive?.[1] ?? detectDelimiter(body, preferredDelimiter);
  // As linhas vazias ficam até o fim: sem elas o número da linha não seria o que o Excel mostra.
  const { data, errors } = Papa.parse(body, { delimiter, header: false });

  const quotes = errors.find((error) => error.type === 'Quotes');
  if (quotes !== undefined) {
    return { ok: false, problem: { kind: 'quotes', row: (quotes.row ?? 0) + 1 } };
  }

  const names = (data[0] ?? []).map((name) => name.trim());
  const lines = data.slice(1);
  // Coluna sem nome e sem valor é sobra de planilha e sai; com valores, o usuário tem de dar um nome a ela.
  const kept: number[] = [];
  for (const [index, name] of names.entries()) {
    if (name !== '') kept.push(index);
    else if (lines.some((line) => !isBlank(line[index] ?? ''))) {
      return { ok: false, problem: { kind: 'unnamed-column', column: index + 1 } };
    }
  }
  if (kept.length === 0) return { ok: false, problem: { kind: 'empty' } };
  const headers = kept.map((index) => names[index]);
  const repeated = headers.find((name, index) => headers.indexOf(name) !== index);
  if (repeated !== undefined) {
    return { ok: false, problem: { kind: 'duplicate-column', name: repeated } };
  }

  const rows: string[][] = [];
  const numbers: number[] = [];
  const overflowing: number[] = [];
  lines.forEach((line, index) => {
    if (line.every(isBlank)) return;
    if (line.slice(names.length).some((value) => !isBlank(value))) overflowing.push(index + 2);
    numbers.push(index + 2);
    rows.push(kept.map((column) => line[column] ?? ''));
  });
  return { ok: true, table: { headers, rows, lines: numbers, overflowing } };
}
