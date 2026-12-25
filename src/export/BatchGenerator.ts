/**
 * BatchGenerator.ts
 *
 * O lote (DEC-032), PURO: quais arquivos saem, com que nome, na ordem, e o que avisar no fim. Não desenha nem grava — quem
 * desenha (o Web Worker, DEC-007) e quem guarda (a pasta ou o ZIP) chegam prontos —, então o teste roda em Node.
 */

import { unreadableCells } from '../csv/CellFormat';
import type { CsvTable } from '../csv/CsvParser';
import { selectRows } from '../csv/RowFilter';
import type { RowSelection } from '../csv/RowFilter';
import { renderRow } from '../template/TemplateRenderer';
import type { EditxTemplate, Page } from '../template/TemplateSchema';
import { dataPages, pageFileName } from './OutputName';
import type { PagePng, PageProblem } from './PageExporter';

/** Um arquivo do lote. */
export interface BatchItem {
  pageId: string;
  /** A linha em `table.rows`, ou `null` na página fixa. */
  row: number | null;
  /** Com a extensão, único no lote. */
  fileName: string;
}

export interface BatchPlan extends RowSelection {
  items: BatchItem[];
}

/** O mesmo aviso em vários arquivos. */
export interface BatchWarning {
  /**
   * `unlinked`: o frame pede uma coluna que o CSV não tem (ou está numa página fixa) — o texto dele fica de fora, porque
   * `{preco}` num arquivo pronto é erro; `unreadable`: valor sem o formato da coluna. Os outros são do `PageProblem`.
   */
  kind: PageProblem['kind'] | 'unlinked' | 'unreadable';
  /** O id do frame; no `unreadable`, o rótulo da coluna. */
  subject: string;
  files: {
    fileName: string;
    /** O número no Excel; `null` na página fixa. */ line: number | null;
  }[];
}

/** Onde os arquivos do lote são guardados. */
export interface BatchOutput {
  /** O lugar, para a tela: a pasta ou o arquivo ZIP. */
  readonly label: string;
  /** O que já foi gravado fica se o lote parar? (Na pasta sim; no ZIP, não.) */
  readonly keepsPartial: boolean;
  write(fileName: string, content: Uint8Array<ArrayBuffer> | string): Promise<void>;
  /** Termina: no ZIP, é aqui que ele é entregue. */
  close(): Promise<void>;
}

/** Nomes únicos sem diferenciar maiúsculas, como o Windows os compara: o segundo «Coca» vira «Coca (2)». */
function uniqueNames(): (name: string) => string {
  const taken = new Set<string>();
  return (name) => {
    let candidate = name;
    for (let copy = 2; taken.has(candidate.normalize('NFC').toLowerCase()); copy++) {
      candidate = `${name} (${copy})`;
    }
    taken.add(candidate.normalize('NFC').toLowerCase());
    return `${candidate}.png`;
  };
}

/** Os arquivos do lote: cada página fixa uma vez, e depois, linha por linha, cada página de dados. */
export function planBatch(template: EditxTemplate, table: CsvTable): BatchPlan {
  const selection = selectRows(template, table);
  const repeated = dataPages(template);
  const unique = uniqueNames();
  const item = (page: Page, row: number | null): BatchItem => ({
    pageId: page.id,
    row,
    fileName: unique(pageFileName(template, page, row === null ? null : { table, row })),
  });
  // Sem linha nenhuma, a capa sozinha não é um lote.
  if (selection.rows.length === 0 || repeated.length === 0) return { ...selection, items: [] };
  return {
    ...selection,
    items: [
      ...template.pages.filter((page) => !repeated.includes(page)).map((page) => item(page, null)),
      ...selection.rows.flatMap((row) => repeated.map((page) => item(page, row))),
    ],
  };
}

/**
 * O template de um arquivo, só com a página dele, e os frames que ficaram sem coluna. O texto deles é escondido; a imagem
 * segue, com a substituta.
 */
function fillItem(
  template: EditxTemplate,
  table: CsvTable,
  { pageId, row }: BatchItem,
): { template: EditxTemplate; unlinked: string[] } {
  const filled = row === null ? template : renderRow(template, table, row);
  const unlinked: string[] = [];
  const pages = filled.pages
    .filter((page) => page.id === pageId)
    .map((page) => ({
      ...page,
      frames: page.frames.map((frame) => {
        if (frame.type === 'shape' || frame.role !== 'data' || !frame.visible) return frame;
        // Numa linha, imagem com a célula vazia também segue «de dados»: a coluna existe, então não é problema.
        if (row !== null && table.headers.includes(frame.csvColumn)) return frame;
        unlinked.push(frame.id);
        return frame.type === 'text' ? { ...frame, visible: false } : frame;
      }),
    }));
  return { template: { ...filled, pages }, unlinked };
}

/** Junta os avisos iguais, na ordem em que aparecem. */
function warningCollector() {
  const warnings = new Map<string, BatchWarning>();
  return {
    add(kind: BatchWarning['kind'], subject: string, file: BatchWarning['files'][number]): void {
      const key = `${kind}\n${subject}`;
      const warning = warnings.get(key) ?? { kind, subject, files: [] };
      warning.files.push(file);
      warnings.set(key, warning);
    },
    list: (): BatchWarning[] => [...warnings.values()],
  };
}

export interface BatchRun {
  template: EditxTemplate;
  table: CsvTable;
  items: readonly BatchItem[];
  /** Desenha a página única do template recebido. */
  render(template: EditxTemplate, pageId: string): Promise<PagePng>;
  output: BatchOutput;
  /** Depois de cada arquivo guardado. */
  onProgress(done: number): void;
  /** Consultado antes de cada arquivo. */
  cancelled(): boolean;
}

/**
 * Gera os arquivos, um por vez. Problema num frame não para o lote (vira aviso); desenhar ou guardar que FALHA para, porque
 * falharia igual nos seguintes: página grande demais, disco cheio, permissão perdida.
 *
 * @returns os avisos dos arquivos gerados.
 * @throws o que `render` ou `output.write` lançar.
 */
export async function runBatch(run: BatchRun): Promise<BatchWarning[]> {
  const { template, table, output } = run;
  const warnings = warningCollector();
  const unreadable = unreadableCells(template, table).map(({ label, csvName, lines }) => ({
    label,
    csvName,
    lines: new Set(lines),
  }));
  let done = 0;
  for (const item of run.items) {
    if (run.cancelled()) break;
    const filled = fillItem(template, table, item);
    const { bytes, problems } = await run.render(filled.template, item.pageId);
    await output.write(item.fileName, bytes);

    const line = item.row === null ? null : table.lines[item.row];
    const file = { fileName: item.fileName, line };
    for (const frameId of filled.unlinked) warnings.add('unlinked', frameId, file);
    for (const { frameId, kind } of problems) {
      // Imagem sem coluna e sem substituta: um aviso só, o que diz a causa.
      if (!filled.unlinked.includes(frameId)) warnings.add(kind, frameId, file);
    }
    const page = template.pages.find((candidate) => candidate.id === item.pageId);
    for (const { label, csvName, lines } of unreadable) {
      const shown = page?.frames.some(
        (frame) => frame.type !== 'shape' && frame.role === 'data' && frame.csvColumn === csvName,
      );
      if (shown === true && line !== null && lines.has(line))
        warnings.add('unreadable', label, file);
    }
    done += 1;
    run.onProgress(done);
  }
  return warnings.list();
}
