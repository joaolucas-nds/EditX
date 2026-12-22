/**
 * Editor.tsx
 *
 * O editor de um projeto aberto: a Toolbar em cima (desfazer, refazer, página, alinhar, distribuir — DEC-025) e a
 * página ativa no canvas, com seleção (um ou vários frames), mover, redimensionar, setas e os atalhos de desfazer; à
 * esquerda, o LayersList (as camadas da página — DEC-028); à direita, o PropertiesPanel (as propriedades do frame
 * selecionado — DEC-026). Os stores nascem UMA vez por montagem: abrir outro projeto remonta o Editor (`key`).
 */

import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import styles from '../App.module.css';
import type { ProjectFiles } from '../project/ProjectFiles';
import { createEditorStores } from '../store/documentStore';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { Transform } from '../types/frame.types';
import { CanvasView } from './CanvasView';
import { createEditorActions } from './EditorActions';
import type { FrameBoxes } from './EditorActions';
import { useEditorShortcuts } from './EditorShortcuts';
import { LayersList } from './LayersList';
import { PropertiesPanel } from './PropertiesPanel';
import { Toolbar } from './Toolbar';
import { UI_TEXT } from './uiText';

interface EditorProps {
  /** O template aberto (o editor guarda uma cópia). */
  template: EditxTemplate;
  /** A pasta do projeto, de onde o canvas lê as imagens (DEC-019). Estável enquanto o projeto está aberto. */
  files: ProjectFiles;
  /** A página que abre; tem de existir no template. */
  pageId: string;
}

/** Tudo o que o editor cria uma vez: stores, ações e os callbacks do canvas (as mesmas funções sempre). */
function createEditor(template: EditxTemplate, pageId: string) {
  const stores = createEditorStores(template, { pageId });
  /** Quem fornece as caixas desenhadas: o `CanvasView` preenche enquanto o canvas existe. */
  const boxes: { current: FrameBoxes | null } = { current: null };
  /** Selecionar tudo, alinhar, distribuir e empurrar (DEC-024). */
  const actions = createEditorActions(stores, () => boxes.current);
  return {
    stores,
    actions,
    boxes,
    /** O gesto no canvas troca a seleção (DEC-023, DEC-024). */
    selectFrames: (ids: string[]): void => stores.selection.getState().select(ids),
    /** O arraste solto grava os `transform` novos — uma entrada de desfazer por gesto (DEC-021, DEC-024). */
    changeFrames: (changes: Record<string, Transform>): void =>
      stores.document.getState().setFrameTransforms(changes),
  };
}

/** O editor do projeto aberto (ver o cabeçalho do arquivo). */
export function Editor({ template: initial, files, pageId: initialPage }: EditorProps) {
  const [editor] = useState(() => createEditor(initial, initialPage));
  const { stores, actions } = editor;
  const template = useStore(stores.document, (state) => state.template);
  const pageId = useStore(stores.document, (state) => state.pageId);
  const selectedIds = useStore(stores.selection, (state) => state.selectedIds);
  useEditorShortcuts(stores, actions);

  // Só no `npm run dev`: o console alcança os stores e as ações do projeto aberto (ex.:
  // `__editx.document.getState().undo()`, `__editx.actions.align('left')`).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const target = window as unknown as { __editx?: typeof stores & { actions: typeof actions } };
    target.__editx = { ...stores, actions };
    return () => {
      delete target.__editx;
    };
  }, [stores, actions]);

  return (
    <div className={styles.app}>
      <div className={styles.toolbar}>
        <Toolbar stores={stores} actions={actions} />
      </div>
      <aside className={styles.layers} aria-label={UI_TEXT.layers.panel}>
        <LayersList stores={stores} />
      </aside>
      <div className={styles.canvas}>
        <CanvasView
          template={template}
          pageId={pageId}
          files={files}
          selectedIds={selectedIds}
          onSelect={editor.selectFrames}
          onFramesChange={editor.changeFrames}
          boxes={editor.boxes}
        />
      </div>
      <aside className={styles.properties} aria-label={UI_TEXT.properties.panel}>
        <PropertiesPanel stores={stores} />
      </aside>
    </div>
  );
}
