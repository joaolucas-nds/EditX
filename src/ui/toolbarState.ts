/**
 * toolbarState.ts
 *
 * A parte PURA da Toolbar (DEC-025), testável em Node: o que cada botão faz (`ToolbarCommand`),
 * quando ele está habilitado e quem ele chama. Sem React e sem ícones — o `Toolbar.tsx` só
 * desenha. Cada comando chama UMA ação: duas ações no mesmo clique leriam a caixa do canvas
 * atrasada (CONTEXT, armadilhas; pendência no STATUS).
 */

import { selectableFrames } from '../canvas/SelectionGeometry';
import type { AlignEdge, DistributeAxis } from '../canvas/SelectionLayout';
import { newTextStyle } from '../template/FrameFactory';
import type { NewFrameKind } from '../template/FrameFactory';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { EditorActions } from './EditorActions';

/** O que um botão da Toolbar faz. */
export type ToolbarCommand =
  | { kind: 'save' }
  | { kind: 'export' }
  | { kind: 'undo' }
  | { kind: 'redo' }
  | { kind: 'insert'; frame: NewFrameKind }
  /** Abre a lista de imagens da pasta; o frame só nasce depois da escolha. */
  | { kind: 'insertImage' }
  | { kind: 'align'; edge: AlignEdge }
  | { kind: 'distribute'; axis: DistributeAxis };

/** Os botões de inserir, na ordem da barra (DEC-033). */
export const INSERT_COMMANDS: readonly ToolbarCommand[] = [
  { kind: 'insert', frame: 'text' },
  { kind: 'insertImage' },
  { kind: 'insert', frame: 'rect' },
  { kind: 'insert', frame: 'ellipse' },
  { kind: 'insert', frame: 'line' },
];

/** Os botões de alinhar, na ordem da barra: três no eixo horizontal, três no vertical. */
export const ALIGN_COMMANDS: readonly ToolbarCommand[] = (
  ['left', 'hcenter', 'right', 'top', 'vcenter', 'bottom'] as const
).map((edge) => ({ kind: 'align', edge }));

/** Os botões de distribuir, na ordem da barra. */
export const DISTRIBUTE_COMMANDS: readonly ToolbarCommand[] = (
  ['horizontal', 'vertical'] as const
).map((axis) => ({ kind: 'distribute', axis }));

/** O que a Toolbar precisa saber do editor para decidir o que mostrar. */
export interface ToolbarInput {
  template: EditxTemplate;
  pageId: string;
  selectedIds: readonly string[];
  /** Salvar faria algo (`canSave` do `saveStore`). */
  canSave: boolean;
  /** Nenhuma exportação em curso (DEC-032). */
  canExport: boolean;
  /** Há o que desfazer (`historyStore.past` não vazio). */
  canUndo: boolean;
  /** Há o que refazer (`historyStore.future` não vazio). */
  canRedo: boolean;
}

export interface ToolbarState {
  canSave: boolean;
  canExport: boolean;
  canUndo: boolean;
  canRedo: boolean;
  /** Texto pede um estilo, e o editor ainda não os cria (DEC-033). */
  canInsertText: boolean;
  /**
   * A que o alinhamento se refere (DEC-024): um frame selecionável, à página; dois ou mais, à
   * seleção; nenhum, `null` (os botões de alinhar ficam desligados).
   */
  alignTarget: 'page' | 'selection' | null;
  /** Distribuir pede três ou mais frames selecionáveis. */
  canDistribute: boolean;
  /** As páginas do documento, na ordem dele, para o seletor. */
  pages: { id: string; label: string }[];
  pageId: string;
}

/**
 * O estado da Toolbar. Conta só os frames selecionáveis da página (visíveis e destravados) —
 * as mesmas regras das `EditorActions`, para nenhum botão ficar ligado sem efeito.
 */
export function toolbarState(input: ToolbarInput): ToolbarState {
  const selectable = new Set(
    selectableFrames(input.template, input.pageId).map((frame) => frame.frameId),
  );
  const count = input.selectedIds.filter((id) => selectable.has(id)).length;
  return {
    canSave: input.canSave,
    canExport: input.canExport,
    canUndo: input.canUndo,
    canRedo: input.canRedo,
    canInsertText: newTextStyle(input.template) !== undefined,
    alignTarget: count === 0 ? null : count === 1 ? 'page' : 'selection',
    canDistribute: count >= 3,
    pages: input.template.pages.map((page) => ({ id: page.id, label: page.label })),
    pageId: input.pageId,
  };
}

/** O botão deste comando está habilitado neste estado? */
export function isEnabled(command: ToolbarCommand, state: ToolbarState): boolean {
  switch (command.kind) {
    case 'save':
      return state.canSave;
    case 'export':
      return state.canExport;
    case 'undo':
      return state.canUndo;
    case 'redo':
      return state.canRedo;
    case 'insert':
      return command.frame !== 'text' || state.canInsertText;
    case 'insertImage':
      return true;
    case 'align':
      return state.alignTarget !== null;
    case 'distribute':
      return state.canDistribute;
  }
}

/** Quem um comando pode chamar. */
export interface ToolbarDeps {
  save(): unknown;
  exportPage(): unknown;
  undo(): unknown;
  redo(): unknown;
  insert(kind: NewFrameKind): unknown;
  chooseImage(): unknown;
  actions: Pick<EditorActions, 'align' | 'distribute'>;
}

/** Executa o comando: exatamente UMA chamada (ver o comentário do módulo). */
export function runCommand(command: ToolbarCommand, deps: ToolbarDeps): void {
  switch (command.kind) {
    case 'save':
      deps.save();
      return;
    case 'export':
      deps.exportPage();
      return;
    case 'undo':
      deps.undo();
      return;
    case 'redo':
      deps.redo();
      return;
    case 'insert':
      deps.insert(command.frame);
      return;
    case 'insertImage':
      deps.chooseImage();
      return;
    case 'align':
      deps.actions.align(command.edge);
      return;
    case 'distribute':
      deps.actions.distribute(command.axis);
      return;
  }
}
