import { useStore } from 'zustand';
import styles from './App.module.css';
import { UrlProjectFiles } from './project/ProjectFiles';
import { createEditorStores } from './store/documentStore';
import { catalogoSimplesExample } from './template/__examples__/catalogo-simples.example';
import type { Transform } from './types/frame.types';
import { CanvasView } from './ui/CanvasView';
import { createEditorActions } from './ui/EditorActions';
import type { FrameBoxes } from './ui/EditorActions';
import { useEditorShortcuts } from './ui/EditorShortcuts';
import { LayersList } from './ui/LayersList';
import { PropertiesPanel } from './ui/PropertiesPanel';
import { Toolbar } from './ui/Toolbar';
import { UI_TEXT } from './ui/uiText';

/**
 * Pasta de projeto do exemplo, servida pelo Vite a partir de `public/exemplo/` (DEC-019).
 * No escopo do módulo: a mesma instância a cada renderização (é dependência de efeito).
 */
const exampleFiles = new UrlProjectFiles('/exemplo/');

/**
 * O editor aberto com o exemplo (DEC-021). Página inicial: `?page=<id>` na URL (ex.:
 * `?page=page-capa`), ou a de produto — atalho de desenvolvimento até existir a UI.
 */
const stores = createEditorStores(catalogoSimplesExample, {
  pageId: new URLSearchParams(window.location.search).get('page') ?? 'page-produto',
});

/** Quem fornece as caixas desenhadas: o `CanvasView` preenche enquanto o canvas existe. */
const canvasBoxes: { current: FrameBoxes | null } = { current: null };

/** Selecionar tudo, alinhar, distribuir e empurrar (DEC-024). No escopo do módulo: as mesmas sempre. */
const actions = createEditorActions(stores, () => canvasBoxes.current);

// Só no `npm run dev`: o console alcança os stores e as ações (ex.:
// `__editx.document.getState().undo()`, `__editx.actions.align('left')`).
if (import.meta.env.DEV) {
  (window as unknown as { __editx?: typeof stores & { actions: typeof actions } }).__editx = {
    ...stores,
    actions,
  };
}

/** O gesto no canvas troca a seleção (DEC-023, DEC-024). No escopo do módulo: a mesma função sempre. */
const selectFrames = (ids: string[]): void => stores.selection.getState().select(ids);

/** O arraste solto grava os `transform` novos — uma entrada de desfazer por gesto (DEC-021, DEC-024). */
const changeFrames = (changes: Record<string, Transform>): void =>
  stores.document.getState().setFrameTransforms(changes);

/**
 * O editor: a Toolbar em cima (desfazer, refazer, página, alinhar, distribuir — DEC-025) e a página
 * ativa no canvas, com seleção (um ou vários frames), mover, redimensionar, setas e os atalhos de
 * desfazer; à esquerda, o LayersList (as camadas da página — DEC-028); à direita, o PropertiesPanel (as
 * propriedades do frame selecionado — DEC-026).
 */
export default function App() {
  const template = useStore(stores.document, (state) => state.template);
  const pageId = useStore(stores.document, (state) => state.pageId);
  const selectedIds = useStore(stores.selection, (state) => state.selectedIds);
  useEditorShortcuts(stores, actions);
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
          files={exampleFiles}
          selectedIds={selectedIds}
          onSelect={selectFrames}
          onFramesChange={changeFrames}
          boxes={canvasBoxes}
        />
      </div>
      <aside className={styles.properties} aria-label={UI_TEXT.properties.panel}>
        <PropertiesPanel stores={stores} />
      </aside>
    </div>
  );
}
