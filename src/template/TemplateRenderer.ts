/**
 * TemplateRenderer.ts
 *
 * O template com os valores de UMA linha do CSV (DEC-031), PURO: cada frame de dados vira o frame fixo correspondente —
 * texto já formatado, imagem com o caminho completo. Quem desenha não sabe que há CSV: o canvas mostra a linha e o lote
 * gera os arquivos a partir do mesmo resultado, então o que se vê é o que sai. O template recebido não muda.
 */

import { formatCell } from '../csv/CellFormat';
import type { CsvTable } from '../csv/CsvParser';
import type { Frame } from '../types/frame.types';
import type { EditxTemplate } from './TemplateSchema';

/**
 * Preenche o template com a linha `index` da tabela.
 *
 * Fica como frame de dados — e aparece como sem CSV — o que a linha não resolve: coluna que o CSV não tem (`{coluna}`), e
 * imagem com a célula vazia (o `fallback`, ou a área reservada).
 */
export function renderRow(template: EditxTemplate, table: CsvTable, index: number): EditxTemplate {
  const row = table.rows[index];
  if (row === undefined) return template;
  const { columns, imageBasePath } = template.csvMapping;

  const fill = (frame: Frame): Frame => {
    if (frame.type === 'shape' || frame.role !== 'data') return frame;
    const { csvColumn, ...rest } = frame;
    const column = table.headers.indexOf(csvColumn);
    if (column === -1) return frame;
    const value = row[column];
    if (rest.type === 'text') {
      const format = columns.find((candidate) => candidate.csvName === csvColumn)?.format ?? null;
      const content = formatCell(value, format).replace(/\r\n?/g, '\n');
      return { ...rest, role: 'static', content };
    }
    const file = value.trim();
    return file === '' ? frame : { ...rest, role: 'static', src: `${imageBasePath}/${file}` };
  };

  return {
    ...template,
    pages: template.pages.map((page) => ({ ...page, frames: page.frames.map(fill) })),
  };
}
