import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Circle,
  Download,
  Image as ImageIcon,
  ImageDown,
  Minus,
  Redo2,
  Save,
  Square,
  Type,
  Undo2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import type { EditorStores } from '../store/documentStore';
import { canSave, isDirty } from '../store/saveStore';
import type { SaveState } from '../store/saveStore';
import type { NewFrameKind } from '../template/FrameFactory';
import type { EditorActions } from './EditorActions';
import styles from './Toolbar.module.css';
import {
  ALIGN_COMMANDS,
  DISTRIBUTE_COMMANDS,
  INSERT_COMMANDS,
  isEnabled,
  runCommand,
  toolbarState,
} from './toolbarState';
import type { ToolbarCommand, ToolbarState } from './toolbarState';
import { UI_TEXT } from './uiText';

export interface ToolbarProps {
  stores: EditorStores;
  actions: EditorActions;
  /** O que já foi salvo e o andamento (DEC-030). */
  save: StoreApi<SaveState>;
  onSave(): void;
  /** «Exportar esta página» em curso (DEC-032). */
  exporting: boolean;
  onExport(): void;
  /** Insere um frame no centro da página (DEC-033). */
  onInsert(kind: NewFrameKind): void;
  /** Abre a lista de imagens da pasta, para inserir uma (DEC-033). */
  onChooseImage(): void;
}

/** Ícone de cada comando (lucide-react, DEC-025). */
function iconOf(command: ToolbarCommand, downloads: boolean): LucideIcon {
  switch (command.kind) {
    case 'save':
      return downloads ? Download : Save;
    case 'export':
      return ImageDown;
    case 'undo':
      return Undo2;
    case 'redo':
      return Redo2;
    case 'insert':
      return { text: Type, rect: Square, ellipse: Circle, line: Minus }[command.frame];
    case 'insertImage':
      return ImageIcon;
    case 'align':
      return {
        left: AlignStartVertical,
        hcenter: AlignCenterVertical,
        right: AlignEndVertical,
        top: AlignStartHorizontal,
        vcenter: AlignCenterHorizontal,
        bottom: AlignEndHorizontal,
      }[command.edge];
    case 'distribute':
      return command.axis === 'horizontal' ? AlignHorizontalSpaceAround : AlignVerticalSpaceAround;
  }
}

/** Texto de cada comando (o `title` e o `aria-label` do botão). */
function labelOf(command: ToolbarCommand, state: ToolbarState, downloads: boolean): string {
  switch (command.kind) {
    case 'save':
      return downloads ? UI_TEXT.save.download : UI_TEXT.save.button;
    case 'export':
      return state.canExport ? UI_TEXT.export.button : UI_TEXT.export.working;
    case 'undo':
      return UI_TEXT.undo;
    case 'redo':
      return UI_TEXT.redo;
    case 'insert':
      return command.frame === 'text' && !state.canInsertText
        ? UI_TEXT.insert.noStyle
        : UI_TEXT.insert[command.frame];
    case 'insertImage':
      return UI_TEXT.insert.image;
    case 'align': {
      const target = state.alignTarget === null ? '' : ` ${UI_TEXT.alignTarget[state.alignTarget]}`;
      return `${UI_TEXT.align[command.edge]}${target}`;
    }
    case 'distribute':
      return UI_TEXT.distribute[command.axis];
  }
}

/**
 * A barra fixa do topo (DEC-025): salvar, exportar a página (DEC-032), desfazer, refazer, a
 * página mostrada, inserir (DEC-033), alinhar e distribuir, e à direita o arquivo aberto com a marca «não salvo» (DEC-030). Lê os stores e
 * desenha; o que cada botão faz e quando está ligado é do `toolbarState.ts`.
 */
export function Toolbar({
  stores,
  actions,
  save,
  onSave,
  exporting,
  onExport,
  onInsert,
  onChooseImage,
}: ToolbarProps): JSX.Element {
  const template = useStore(stores.document, (s) => s.template);
  const pageId = useStore(stores.document, (s) => s.pageId);
  const selectedIds = useStore(stores.selection, (s) => s.selectedIds);
  const canUndo = useStore(stores.history, (s) => s.past.length > 0);
  const canRedo = useStore(stores.history, (s) => s.future.length > 0);
  const saveState = useStore(save);
  const { downloads } = saveState;
  const state = toolbarState({
    template,
    pageId,
    selectedIds,
    canSave: canSave(template, saveState),
    canExport: !exporting,
    canUndo,
    canRedo,
  });

  const button = (command: ToolbarCommand, key: string): JSX.Element => {
    const Icon = iconOf(command, downloads);
    const label = labelOf(command, state, downloads);
    return (
      <button
        key={key}
        type="button"
        className={styles.button}
        title={label}
        aria-label={label}
        disabled={!isEnabled(command, state)}
        onClick={() =>
          runCommand(command, {
            save: onSave,
            exportPage: onExport,
            undo: () => stores.document.getState().undo(),
            redo: () => stores.document.getState().redo(),
            insert: onInsert,
            chooseImage: onChooseImage,
            actions,
          })
        }
      >
        <Icon size={18} aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className={styles.toolbar} role="toolbar" aria-label={UI_TEXT.toolbar}>
      <div className={styles.group}>
        {button({ kind: 'save' }, 'save')}
        {button({ kind: 'export' }, 'export')}
        {button({ kind: 'undo' }, 'undo')}
        {button({ kind: 'redo' }, 'redo')}
      </div>
      <div className={styles.separator} />
      <label className={styles.page}>
        {UI_TEXT.page}
        <select
          value={state.pageId}
          onChange={(event) => {
            stores.document.getState().setPage(event.target.value);
            // O foco volta ao corpo: com o seletor focado, as setas trocariam de página em vez
            // de empurrar a seleção.
            event.currentTarget.blur();
          }}
        >
          {state.pages.map((page) => (
            <option key={page.id} value={page.id}>
              {page.label}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.separator} />
      <div className={styles.group}>
        {INSERT_COMMANDS.map((command, index) => button(command, `insert-${index}`))}
      </div>
      <div className={styles.separator} />
      <div className={styles.group}>
        {ALIGN_COMMANDS.map((command, index) => button(command, `align-${index}`))}
      </div>
      <div className={styles.separator} />
      <div className={styles.group}>
        {DISTRIBUTE_COMMANDS.map((command, index) => button(command, `distribute-${index}`))}
      </div>
      <div className={styles.file}>
        <span className={styles.fileName} title={saveState.fileName}>
          {saveState.fileName}
        </span>
        {isDirty(template, saveState) && (
          <span className={styles.unsaved}>{UI_TEXT.save.unsaved}</span>
        )}
      </div>
    </div>
  );
}
