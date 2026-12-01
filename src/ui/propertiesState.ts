/**
 * propertiesState.ts
 *
 * A parte PURA do PropertiesPanel (DEC-026), testável em Node: o que o painel mostra para a
 * seleção atual e como um valor digitado vira mudança no documento. Sem React — o
 * `PropertiesPanel.tsx` só desenha. Aqui, posição e tamanho e o estado geral; as seções de
 * texto, imagem e forma moram em `frameProps.ts` (wo0029).
 */

import { fromPx, toPx } from '../canvas/PageGeometry';
import {
  findFrame,
  MIN_FRAME_MM,
  resizeAxes,
  sameTransform,
  selectableFrames,
} from '../canvas/SelectionGeometry';
import type { EditorStores } from '../store/documentStore';
import type { DocumentUnit, EditxTemplate } from '../template/TemplateSchema';
import type { Frame, Transform } from '../types/frame.types';
import { parseDecimal } from './decimalText';
import { frameSection } from './frameProps';
import type { FrameSection } from './frameProps';

/** Os campos de posição e tamanho, na ordem do painel. */
export type GeometryKey = 'x' | 'y' | 'width' | 'height';
export const GEOMETRY_KEYS: readonly GeometryKey[] = ['x', 'y', 'width', 'height'];

export interface GeometryField {
  key: GeometryKey;
  /** O valor do `transform`, na unidade do documento. */
  value: number;
  /** Desligado no eixo que o texto faz crescer (a mesma regra das alças, DEC-023). */
  enabled: boolean;
}

/** O que o painel mostra. */
export type PropertiesState =
  | { kind: 'none' }
  /** Vários frames: só a contagem — sem edição em lote (DEC-026). */
  | { kind: 'many'; count: number }
  | {
      kind: 'one';
      frameId: string;
      frameType: Frame['type'];
      unit: DocumentUnit;
      geometry: GeometryField[];
      /** A seção do tipo do frame (texto, imagem ou forma). */
      section: FrameSection;
      /** As cores da marca (`palette.brand`), como amostras nos campos de cor. */
      brand: { name: string; hex: string }[];
    };

/**
 * O estado do painel. Conta só os frames selecionáveis da página (visíveis e destravados) — as
 * mesmas regras da Toolbar e das ações.
 */
export function propertiesState(
  template: EditxTemplate,
  pageId: string,
  selectedIds: readonly string[],
): PropertiesState {
  const selectable = new Set(selectableFrames(template, pageId).map((frame) => frame.frameId));
  const ids = selectedIds.filter((id) => selectable.has(id));
  if (ids.length === 0) return { kind: 'none' };
  if (ids.length > 1) return { kind: 'many', count: ids.length };
  const frame = findFrame(template, ids[0]);
  if (frame === undefined) return { kind: 'none' };
  return {
    kind: 'one',
    frameId: frame.id,
    frameType: frame.type,
    unit: template.document.unit,
    geometry: GEOMETRY_KEYS.map((key) => ({
      key,
      value: frame.transform[key],
      enabled: geometryEnabled(frame, key),
    })),
    section: frameSection(template, frame),
    brand: template.palette.brand.map(({ name, hex }) => ({ name, hex })),
  };
}

/** O campo `key` deste frame aceita edição? */
function geometryEnabled(frame: Frame, key: GeometryKey): boolean {
  const axes = resizeAxes(frame);
  if (key === 'width') return axes !== 'height';
  if (key === 'height') return axes !== 'width';
  return true;
}

/**
 * O `transform` novo com o texto digitado no campo `key`, ou `null` se recusado: texto que não é
 * número, ou campo desligado. Arredonda a 0,01 da unidade (como o `fromPx`); largura e altura não
 * ficam abaixo de `MIN_FRAME_MM` — a mesma regra do arraste.
 */
export function geometryChange(
  frame: Frame,
  unit: DocumentUnit,
  key: GeometryKey,
  text: string,
): Transform | null {
  const parsed = parseDecimal(text);
  if (parsed === null || !geometryEnabled(frame, key)) return null;
  let value = Math.round(parsed * 100) / 100 + 0;
  if (key === 'width' || key === 'height') {
    value = Math.max(value, fromPx(toPx(MIN_FRAME_MM, 'mm'), unit));
  }
  return { ...frame.transform, [key]: value };
}

/**
 * Grava o texto do campo `key` no frame `frameId` — o frame de QUANDO o campo ganhou o foco, não
 * o selecionado agora (clicar noutro frame confirma no antigo). Uma entrada de desfazer; valor
 * recusado ou igual não muda nada.
 *
 * @returns se o documento mudou.
 */
export function commitGeometry(
  stores: EditorStores,
  frameId: string,
  key: GeometryKey,
  text: string,
): boolean {
  const { template } = stores.document.getState();
  const frame = findFrame(template, frameId);
  if (frame === undefined) return false;
  const next = geometryChange(frame, template.document.unit, key, text);
  if (next === null || sameTransform(next, frame.transform)) return false;
  stores.document.getState().setFrameTransform(frameId, next);
  return true;
}
