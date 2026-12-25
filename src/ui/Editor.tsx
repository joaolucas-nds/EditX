/**
 * Editor.tsx
 *
 * O editor de um projeto aberto: a Toolbar em cima (desfazer, refazer, página, alinhar, distribuir — DEC-025) e a
 * página ativa no canvas, com seleção (um ou vários frames), mover, redimensionar, setas e os atalhos de desfazer; à
 * esquerda, o LayersList (as camadas da página — DEC-028); à direita, o PropertiesPanel (as propriedades do frame
 * selecionado — DEC-026). Salvar (botão e Ctrl+S) e o aviso ao fechar a aba com mudança são da DEC-030; os dados do CSV,
 * embaixo das camadas, da DEC-031. Os stores nascem UMA vez por montagem: abrir outro projeto remonta o Editor (`key`).
 */

import { useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import styles from '../App.module.css';
import { decodeImageInBrowser } from '../canvas/FrameImage';
import { renderPagePng } from '../export/PageExporter';
import { downloadFile, downloadText } from '../project/browserFolders';
import type { ProjectData } from '../project/ProjectFiles';
import { createCsvStore, previewTemplate } from '../store/csvStore';
import { createEditorStores } from '../store/documentStore';
import { createExportStore } from '../store/exportStore';
import { createSaveStore, isDirty } from '../store/saveStore';
import type { SaveTarget } from '../store/saveStore';
import type { EditxTemplate } from '../template/TemplateSchema';
import { FontRegistry } from '../text/FontRegistry';
import type { Transform } from '../types/frame.types';
import { CanvasView } from './CanvasView';
import { DataPanel } from './DataPanel';
import { createEditorActions } from './EditorActions';
import type { FrameBoxes } from './EditorActions';
import { commitFocusedField, useEditorShortcuts } from './EditorShortcuts';
import { ExportNotice } from './ExportNotice';
import { LayersList } from './LayersList';
import { PropertiesPanel } from './PropertiesPanel';
import { SaveNotice } from './SaveNotice';
import { Toolbar } from './Toolbar';
import { UI_TEXT } from './uiText';

interface EditorProps {
  /** O template aberto (o editor guarda uma cópia). */
  template: EditxTemplate;
  /** A pasta do projeto, de onde vêm as imagens (DEC-019) e o CSV (DEC-031). Estável enquanto o projeto está aberto. */
  files: ProjectData;
  /** Onde salvar (DEC-030). */
  target: SaveTarget;
  /** A página que abre; tem de existir no template. */
  pageId: string;
}

/** As fontes da exportação, carregadas na primeira vez que se exporta. */
const exportFonts = new FontRegistry();

/** Tudo o que o editor cria uma vez: stores, ações e os callbacks do canvas (as mesmas funções sempre). */
function createEditor(
  template: EditxTemplate,
  pageId: string,
  target: SaveTarget,
  files: ProjectData,
) {
  const stores = createEditorStores(template, { pageId });
  const save = createSaveStore(stores.document, target, { download: downloadText });
  const csv = createCsvStore(stores.document, files);
  const exporter = createExportStore(stores.document, csv, {
    // Sem o cache de imagens do canvas: o arquivo sai com a foto que está na pasta agora.
    render: (shown, page) =>
      renderPagePng(shown, page, { files, fonts: exportFonts, decode: decodeImageInBrowser }),
    download: (fileName, bytes) => downloadFile(fileName, bytes, 'image/png'),
  });
  /** Quem fornece as caixas desenhadas: o `CanvasView` preenche enquanto o canvas existe. */
  const boxes: { current: FrameBoxes | null } = { current: null };
  /** Selecionar tudo, alinhar, distribuir e empurrar (DEC-024). */
  const actions = createEditorActions(stores, () => boxes.current);
  return {
    stores,
    actions,
    save,
    csv,
    exporter,
    /** Exporta a página da tela, com o que está digitado num campo ainda aberto. */
    exportNow: (): void => {
      commitFocusedField();
      void exporter.getState().exportPage();
    },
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
  const [editor] = useState(() => createEditor(initial, initialPage, target, files));
  const { stores, actions, save, csv, exporter, saveNow, exportNow } = editor;
  const template = useStore(stores.document, (state) => state.template);
  const pageId = useStore(stores.document, (state) => state.pageId);
  const selectedIds = useStore(stores.selection, (state) => state.selectedIds);
  const exporting = useStore(exporter, (state) => state.status.kind === 'working');
  const loaded = useStore(csv, (state) => state.loaded);
  const preview = useStore(csv, (state) => state.preview);
  const row = useStore(csv, (state) => state.row);
  // Só o canvas recebe a linha do CSV (DEC-031); os painéis e o que se salva são do template de verdade. Memorizado: um
  // objeto novo a cada renderização redesenharia a página.
  const shown = useMemo(
    () => previewTemplate(template, { loaded, preview, row }),
    [template, loaded, preview, row],
  );
  useEditorShortcuts(stores, actions, saveNow);

  // O projeto que já tem CSV reabre com os dados (DEC-031). A leitura em curso ignora a 2ª montagem do StrictMode.
  useEffect(() => {
    void csv.getState().refresh();
  }, [csv]);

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
      __editx?: typeof stores & { actions: typeof actions; save: typeof save; csv: typeof csv };
    };
    target.__editx = { ...stores, actions, save, csv };
    return () => {
      delete target.__editx;
    };
  }, [stores, actions, save, csv]);

  return (
    <div className={styles.app}>
      <div className={styles.toolbar}>
        <Toolbar
          stores={stores}
          actions={actions}
          save={save}
          onSave={saveNow}
          exporting={exporting}
          onExport={exportNow}
        />
      </div>
      <aside className={styles.layers}>
        <section className={styles.layersList} aria-label={UI_TEXT.layers.panel}>
          <LayersList stores={stores} />
        </section>
        <div className={styles.data}>
          <DataPanel stores={stores} csv={csv} />
        </div>
      </aside>
      <div className={styles.canvas}>
        <CanvasView
          template={shown}
          pageId={pageId}
          files={files}
          selectedIds={selectedIds}
          onSelect={editor.selectFrames}
          onFramesChange={editor.changeFrames}
          boxes={editor.boxes}
        />
      </div>
      <div className={styles.notices}>
        <SaveNotice save={save} />
        <ExportNotice stores={stores} exporter={exporter} />
      </div>
      <aside className={styles.properties} aria-label={UI_TEXT.properties.panel}>
        <PropertiesPanel stores={stores} />
      </aside>
    </div>
  );
}
