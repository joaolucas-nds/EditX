/**
 * ColumnMapper.ts
 *
 * Liga as colunas do CSV às do template (DEC-031), PURO: pelo nome, sem diferenciar maiúsculas, acentos e espaços das
 * pontas, e só quando há UM candidato — ligar errado em silêncio põe o preço no lugar do nome. O que sobra o usuário
 * resolve (`linkColumn`). As funções que mudam recebem o template da receita do `updateTemplate` e o alteram no lugar.
 */

import type { ColumnType, EditxTemplate } from '../template/TemplateSchema';
import type { CsvTable } from './CsvParser';

/** O nome como se compara: «Preço » e `preco` dão o mesmo. */
export function columnKey(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
}

/** As colunas que os frames usam, sem repetir, na ordem do documento. */
export function usedColumns(template: EditxTemplate): string[] {
  const names = template.pages.flatMap((page) =>
    page.frames.flatMap((frame) =>
      frame.type !== 'shape' && frame.role === 'data' ? [frame.csvColumn] : [],
    ),
  );
  return [...new Set(names)];
}

/** As colunas que algum frame usa e o CSV não tem — as que o usuário precisa resolver. */
export function missingColumns(template: EditxTemplate, headers: readonly string[]): string[] {
  return usedColumns(template).filter((name) => !headers.includes(name));
}

/**
 * Faz tudo o que usava a coluna `from` usar a coluna `to` do CSV: os frames, a lista de colunas, o nome dos arquivos
 * gerados e o filtro. A definição de `from` (rótulo, tipo, formato) vai junto, porque é a que o template preparou — a
 * menos que algum frame já use `to`: aí vale a de `to`, senão mudaria o que ele mostra.
 */
export function linkColumn(template: EditxTemplate, from: string, to: string): void {
  if (from === to) return;
  const mapping = template.csvMapping;
  const definition = mapping.columns.find((column) => column.csvName === from);
  const keepTarget =
    definition === undefined ||
    (usedColumns(template).includes(to) && mapping.columns.some((c) => c.csvName === to));
  mapping.columns = mapping.columns.filter((column) => column.csvName !== (keepTarget ? from : to));
  if (!keepTarget) definition.csvName = to;

  for (const page of template.pages) {
    for (const frame of page.frames) {
      if (frame.type !== 'shape' && frame.role === 'data' && frame.csvColumn === from) {
        frame.csvColumn = to;
      }
    }
  }
  mapping.outputNaming = mapping.outputNaming.replaceAll(`{${from}}`, `{${to}}`);
  if (mapping.skipRowsWhere?.column === from) mapping.skipRowsWhere.column = to;
}

/** O valor parece um arquivo de imagem? */
const IMAGE_FILE = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i;

/** Imagem se a maioria dos valores preenchidos parece arquivo de imagem («sem foto» numa linha não muda o tipo). */
function guessType(table: CsvTable, column: number): ColumnType {
  const values = table.rows.map((row) => row[column].trim()).filter((value) => value !== '');
  const images = values.filter((value) => IMAGE_FILE.test(value)).length;
  return images > values.length / 2 ? 'image' : 'text';
}

/** Os pares template → CSV que só diferem em maiúsculas, acentos ou espaços, quando não há dúvida. */
function sureLinks(template: EditxTemplate, headers: readonly string[]): [string, string][] {
  const mapping = template.csvMapping;
  const known = new Set([
    ...mapping.columns.map((column) => column.csvName),
    ...usedColumns(template),
    ...[...mapping.outputNaming.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]),
    ...(mapping.skipRowsWhere === undefined ? [] : [mapping.skipRowsWhere.column]),
  ]);
  const pending = [...known].filter((name) => !headers.includes(name));
  const free = headers.filter((header) => !known.has(header));
  return pending.flatMap((name): [string, string][] => {
    const key = columnKey(name);
    const candidates = free.filter((header) => columnKey(header) === key);
    const rivals = pending.filter((other) => columnKey(other) === key);
    return candidates.length === 1 && rivals.length === 1 ? [[name, candidates[0]]] : [];
  });
}

/**
 * Prepara o template para um CSV: guarda o nome do arquivo, liga as colunas sem dúvida e acrescenta à lista as que o
 * template não conhecia. Coluna do template que não está no CSV fica como está (`missingColumns` a mostra). Com o mesmo
 * CSV de antes, não muda nada.
 */
export function applyCsv(template: EditxTemplate, fileName: string, table: CsvTable): void {
  const mapping = template.csvMapping;
  mapping.sourceFile = fileName;
  for (const [from, to] of sureLinks(template, table.headers)) linkColumn(template, from, to);
  table.headers.forEach((header, index) => {
    if (mapping.columns.some((column) => column.csvName === header)) return;
    mapping.columns.push({
      csvName: header,
      label: header,
      type: guessType(table, index),
      format: null,
    });
  });
}
