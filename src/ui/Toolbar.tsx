import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Redo2,
  Undo2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { JSX } from 'react';
import { useStore } from 'zustand';
import type { EditorStores } from '../store/documentStore';
import type { EditorActions } from './EditorActions';
import styles from './Toolbar.module.css';
import {
  ALIGN_COMMANDS,
  DISTRIBUTE_COMMANDS,
  isEnabled,
  runCommand,
  toolbarState,
} from './toolbarState';
import type { ToolbarCommand, ToolbarState } from './toolbarState';
import { UI_TEXT } from './uiText';

export interface ToolbarProps {
  stores: EditorStores;
  actions: EditorActions;
}

/** Ícone de cada comando (lucide-react, DEC-025). */
function iconOf(command: ToolbarCommand): LucideIcon {
  switch (command.kind) {
    case 'undo':
      return Undo2;
    case 'redo':
      return Redo2;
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
function labelOf(command: ToolbarCommand, state: ToolbarState): string {
  switch (command.kind) {
    case 'undo':
      return UI_TEXT.undo;
    case 'redo':
      return UI_TEXT.redo;
    case 'align': {
      const target = state.alignTarget === null ? '' : ` ${UI_TEXT.alignTarget[state.alignTarget]}`;
      return `${UI_TEXT.align[command.edge]}${target}`;
    }
    case 'distribute':
      return UI_TEXT.distribute[command.axis];
  }
}

/**
 * A barra fixa do topo (DEC-025): desfazer, refazer, a página mostrada, alinhar e distribuir. Lê
 * os stores e desenha; o que cada botão faz e quando está ligado é do `toolbarState.ts`.
 */
export function Toolbar({ stores, actions }: ToolbarProps): JSX.Element {
  const template = useStore(stores.document, (s) => s.template);
  const pageId = useStore(stores.document, (s) => s.pageId);
  const selectedIds = useStore(stores.selection, (s) => s.selectedIds);
  const canUndo = useStore(stores.history, (s) => s.past.length > 0);
  const canRedo = useStore(stores.history, (s) => s.future.length > 0);
  const state = toolbarState({ template, pageId, selectedIds, canUndo, canRedo });

  const button = (command: ToolbarCommand, key: string): JSX.Element => {
    const Icon = iconOf(command);
    const label = labelOf(command, state);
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
            undo: () => stores.document.getState().undo(),
            redo: () => stores.document.getState().redo(),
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
        {ALIGN_COMMANDS.map((command, index) => button(command, `align-${index}`))}
      </div>
      <div className={styles.separator} />
      <div className={styles.group}>
        {DISTRIBUTE_COMMANDS.map((command, index) => button(command, `distribute-${index}`))}
      </div>
    </div>
  );
}
