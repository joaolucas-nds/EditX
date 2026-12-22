/**
 * Editor.tsx
 *
 * O editor de um projeto aberto: a Toolbar em cima (desfazer, refazer, página, alinhar, distribuir — DEC-025) e a
 * página ativa no canvas, com seleção (um ou vários frames), mover, redimensionar, setas e os atalhos de desfazer; à
 * esquerda, o LayersList (as camadas da página — DEC-028); à direita, o PropertiesPanel (as propriedades do frame
 * selecionado — DEC-026). Salvar (botão e Ctrl+S) e o aviso ao fechar a aba com mudança são da DEC-030. Os stores nascem UMA vez por montagem: abrir outro projeto remonta o Editor (`key`).
 */

import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import styles from '../App.module.css';
import { downloadText } from '../project/browserFolders';
import type { ProjectFiles } from '../project/ProjectFiles';
import { createEditorStores } from '../store/documentStore';
import { createSaveStore, isDirty } from '../store/saveStore';
import type { SaveTarget } from '../store/saveStore';
import type { EditxTemplate } from '../template/TemplateSchema';
import type { Transform } from '../types/frame.types';
import { CanvasView } from './CanvasView';
import { createEditorActions } from './EditorActions';
import type { FrameBoxes } from './EditorActions';
import { commitFocusedField, useEditorShortcuts } from './EditorShortcuts';
import { LayersList } from './LayersList';
import { PropertiesPanel } from './PropertiesPanel';
import { SaveNotice } from './SaveNotice';
import { Toolbar } from './Toolbar';
import { UI_TEXT } from './uiText';

interface EditorProps {
  /** O template aberto (o editor guarda uma cópia). */
  template: EditxTemplate;
  /** A pasta do projeto, de onde o canvas lê as imagens (DEC-019). Estável enquanto o projeto está aberto. */
  files: ProjectFiles;
  /** Onde salvar (DEC-030). */
  target: SaveTarget;
  /** A página que abre; tem de existir no template. */
  pageId: string;
}

/** Tudo o que o editor cria uma vez: stores, ações e os callbacks do canvas (as mesmas funções sempre). */
function createEditor(template: EditxTemplate, pageId: string, target: SaveTarget) {
  const stores = createEditorStores(template, { pageId });
  const save = createSaveStore(stores.document, target, { download: downloadText });
  /** Quem fornece as caixas desenhadas: o `CanvasView` preenche enquanto o canvas existe. */
  const boxes: { current: FrameBoxes | null } = { current: null };
  /** Selecionar tudo, alinhar, distribuir e empurrar (DEC-024). */
  const actions = createEditorActions(stores, () => boxes.current);
  return {
    stores,
    actions,
    save,
    /** Salva com o que está digitado num campo ainda aberto. */
    saveNow: (): void => {
      commitFocusedField();
      void save.getState().save();
    },
    boxes,
    /** O gesto no canvas troca a seleção (DEC-023, DEC-024). */
    selectFrames: (ids: string[]): void => stores.selection.getState().select(ids),
    /** O arraste solto grava os `transform` novos — uma entrada de desfazer por gesto (DEC-021, DEC-024). */
    changeFrames: (changes: Record<string, Transform>): void =>
      stores.document.getState().setFrameTransforms(changes),
  };
}

/** O editor do projeto aberto (ver o cabeçalho do arquivo). */
export function Editor({ template: initial, files, target, pageId: initialPage }: EditorProps) {
  const [editor] = useState(() => createEditor(initial, initialPage, target));
  const { stores, actions, save, saveNow } = editor;
  const template = useStore(stores.document, (state) => state.template);
  const pageId = useStore(stores.document, (state) => state.pageId);
  const selectedIds = useStore(stores.selection, (state) => state.selectedIds);
  useEditorShortcuts(stores, actions, saveNow);

  // Fechar ou recarregar a aba com mudança não salva: o navegador pergunta antes.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent): void => {
      commitFocusedField();
      if (!isDirty(stores.document.getState().template, save.getState())) return;
      event.preventDefault();
      event.returnValue = true; // navegadores antigos ignoram o preventDefault
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [stores, save]);

  // Só no `npm run dev`: o console alcança os stores e as ações do projeto aberto (ex.:
  // `__editx.document.getState().undo()`, `__editx.actions.align('left')`).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const target = window as unknown as {
      __editx?: typeof stores & { actions: typeof actions; save: typeof save };
    };
    target.__editx = { ...stores, actions, save };
    return () => {
      delete target.__editx;
    };
  }, [stores, actions, save]);

  return (
    <div className={styles.app}>
      <div className={styles.toolbar}>
        <Toolbar stores={stores} actions={actions} save={save} onSave={saveNow} />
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
      <SaveNotice save={save} />
      <aside className={styles.properties} aria-label={UI_TEXT.properties.panel}>
        <PropertiesPanel stores={stores} />
      </aside>
    </div>
  );
}
