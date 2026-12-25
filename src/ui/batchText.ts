/**
 * batchText.ts
 *
 * O aviso do lote em uma frase, PURO: a mesma na tela e no `avisos.txt` (DEC-032).
 */

import { findFrame } from '../canvas/SelectionGeometry';
import type { BatchWarning } from '../export/BatchGenerator';
import type { EditxTemplate } from '../template/TemplateSchema';
import { layerTitle } from './layersState';
import { UI_TEXT } from './uiText';

/** O que houve, com o nome que o frame tem na lista de camadas (o id, se ele já foi apagado). */
export function describeWarning(template: EditxTemplate, { kind, subject }: BatchWarning): string {
  if (kind === 'unreadable') return UI_TEXT.batch.unreadable(subject);
  const frame = findFrame(template, subject);
  const title = frame === undefined ? subject : layerTitle(frame);
  return kind === 'unlinked' ? UI_TEXT.batch.unlinked(title) : UI_TEXT.export.problems[kind](title);
}
