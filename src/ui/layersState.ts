/**
 * layersState.ts
 *
 * A parte PURA do LayersList (DEC-028), testável em Node: o que a lista mostra (os frames da página mostrada, o da
 * frente em cima, com um nome derivado), a nova ordem depois de um arraste, e o que um clique, o olho e o cadeado
 * fazem no documento e na seleção. Sem React — o `LayersList.tsx` só desenha.
 */

import { drawOrder } from '../canvas/SelectionGeometry';
import type { EditorStores } from '../store/documentStore';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { Frame } from '../types/frame.types';
import { UI_TEXT } from './uiText';

const TEXT = UI_TEXT.layers;

/** Quantos caracteres do texto fixo entram no nome derivado. */
const TITLE_CHARS = 28;

/** Um item da lista. */
export interface LayerItem {
  frameId: string;
  type: Frame['type'];
  /** O nome derivado: o tipo e o que o frame mostra (DEC-028). */
  title: string;
  visible: boolean;
  lock: boolean;
  /** Visível e destravado: o clique o seleciona. Senão, o clique só marca o item e mostra a dica. */
  selectable: boolean;
  selected: boolean;
}

/**
 * O nome do frame na lista, derivado do tipo e do que ele mostra — o formato não tem campo de nome (DEC-028): «Texto ·
 * Ofertas de Verão» (fixo: a primeira linha, recortada), «Texto · {nome}» (coluna do CSV), «Imagem · foto.png» (o
 * arquivo, sem a pasta), «Imagem · {arquivo_imagem}», «Forma · retângulo».
 */
export function layerTitle(frame: Frame): string {
  const type = UI_TEXT.properties.types[frame.type];
  if (frame.type === 'shape') return `${type} · ${TEXT.shapes[frame.shape]}`;
  if (frame.role === 'data') return `${type} · {${frame.csvColumn}}`;
  if (frame.type === 'image') {
    const file = frame.src
      .split(/[\\/]/)
      .filter((part) => part !== '')
      .pop();
    return `${type} · ${file ?? TEXT.noFile}`;
  }
  const line = frame.content.split('\n')[0].trim();
  if (line === '') return `${type} · ${TEXT.emptyText}`;
  return `${type} · ${line.length > TITLE_CHARS ? `${line.slice(0, TITLE_CHARS).trimEnd()}…` : line}`;
}

/** Os frames da página, na ordem da lista: o da FRENTE primeiro (o contrário do desenho). */
function listOrder(template: EditxTemplate, pageId: string): Frame[] {
  const page = template.pages.find((candidate) => candidate.id === pageId);
  if (page === undefined) throw new Error(`A página "${pageId}" não existe no template.`);
  return drawOrder(page.frames).reverse();
}

/**
 * O que a lista mostra: os frames da página `pageId`, o da frente em cima — escondidos e travados inclusive (é aqui
 * que eles se destravam e se mostram).
 *
 * @throws Error se a página não existe.
 */
export function layersState(
  template: EditxTemplate,
  pageId: string,
  selectedIds: readonly string[],
): LayerItem[] {
  const selected = new Set(selectedIds);
  return listOrder(template, pageId).map((frame) => ({
    frameId: frame.id,
    type: frame.type,
    title: layerTitle(frame),
    visible: frame.visible,
    lock: frame.lock,
    selectable: frame.visible && !frame.lock,
    selected: selected.has(frame.id),
  }));
}

/**
 * Os `zIndex` novos depois de soltar `frameId` na posição `toIndex` da lista (0 = antes do primeiro, n = depois do
 * último). Renumera a página inteira, 0 no fundo: o `zIndex` aceita empate, e a ordem que a lista mostra só fica
 * escrita num campo depois disso — o desenho de quem não se moveu não muda (DEC-028).
 *
 * @returns o `zIndex` de cada frame da página, ou `null` se a ordem não muda (soltou no mesmo lugar).
 */
export function reorderZ(
  template: EditxTemplate,
  pageId: string,
  frameId: string,
  toIndex: number,
): Record<string, number> | null {
  const ids = listOrder(template, pageId).map((frame) => frame.id);
  const from = ids.indexOf(frameId);
  if (from < 0) return null;
  const slot = Math.max(0, Math.min(ids.length, toIndex));
  // Tirar o item antes de inserir desloca as posições abaixo dele.
  const insertAt = slot > from ? slot - 1 : slot;
  if (insertAt === from) return null;
  const next = ids.filter((id) => id !== frameId);
  next.splice(insertAt, 0, frameId);
  const z: Record<string, number> = {};
  next.reverse().forEach((id, index) => {
    z[id] = index;
  });
  return z;
}

/**
 * Solta `frameId` na posição `toIndex` da lista: UMA entrada de desfazer, só com os frames cujo `zIndex` muda.
 *
 * @returns se o documento mudou.
 */
export function commitReorder(stores: EditorStores, frameId: string, toIndex: number): boolean {
  const { template, pageId } = stores.document.getState();
  const z = reorderZ(template, pageId, frameId, toIndex);
  if (z === null) return false;
  const changes = Object.fromEntries(Object.entries(z).map(([id, zIndex]) => [id, { zIndex }]));
  return stores.document.getState().setFramesProps(changes, { label: `ordem ${frameId}` });
}

/**
 * O clique no nome de um item. Selecionável: seleciona como no canvas (com `additive`, Shift, soma ou tira).
 * Travado ou escondido: não entra na seleção (DEC-028) — quem desenha marca o item e mostra a dica.
 *
 * @returns se o clique mudou a seleção; `false` = o frame não se seleciona.
 */
export function clickLayer(stores: EditorStores, frameId: string, additive: boolean): boolean {
  const { template, pageId } = stores.document.getState();
  const item = layersState(template, pageId, []).find((layer) => layer.frameId === frameId);
  if (item === undefined || !item.selectable) return false;
  const selection = stores.selection.getState();
  if (!additive) {
    selection.select([frameId]);
  } else if (selection.selectedIds.includes(frameId)) {
    selection.select(selection.selectedIds.filter((id) => id !== frameId));
  } else {
    selection.select([...selection.selectedIds, frameId]);
  }
  return true;
}

/**
 * O olho (`visible`) ou o cadeado (`lock`) de um item: inverte o campo numa entrada de desfazer, sem trocar a seleção
 * dos outros frames. O próprio frame sai da seleção se deixar de ser selecionável (escondido ou travado).
 *
 * @returns se o documento mudou.
 */
export function toggleLayer(
  stores: EditorStores,
  frameId: string,
  key: 'visible' | 'lock',
): boolean {
  const { template, pageId } = stores.document.getState();
  const frame = listOrder(template, pageId).find((candidate) => candidate.id === frameId);
  if (frame === undefined) return false;
  const value = !frame[key];
  const verb = key === 'lock' ? (value ? 'travar' : 'destravar') : value ? 'mostrar' : 'esconder';
  const changed = stores.document
    .getState()
    .setFrameProps(frameId, { [key]: value }, { label: `${verb} ${frameId}` });
  const blocked = key === 'lock' ? value : !value;
  const selection = stores.selection.getState();
  if (changed && blocked && selection.selectedIds.includes(frameId)) {
    selection.select(selection.selectedIds.filter((id) => id !== frameId));
  }
  return changed;
}
