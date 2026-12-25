/**
 * exportStore.ts
 *
 * O andamento de «Exportar esta página» (DEC-032): o que está na tela vira um PNG baixado. Não conhece o navegador — quem
 * desenha e quem baixa chegam prontos —, então o teste roda em Node.
 */

import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { pageFileName } from '../export/OutputName';
import type { PagePng, PageProblem } from '../export/PageExporter';
import type { EditxTemplate } from '../template/TemplateSchema';
import { currentCsv, previewTemplate } from './csvStore';
import type { CsvState } from './csvStore';
import type { DocumentState } from './documentStore';

/** `done` só existe com o que avisar: sem problema, o download que aparece no navegador já diz que terminou. */
export type ExportStatus =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'done'; fileName: string; problems: PageProblem[] }
  | { kind: 'failed' };

export interface ExportState {
  status: ExportStatus;
  /** Baixa a página mostrada, com a linha do CSV que estiver na tela. Uma por vez. */
  exportPage(): Promise<void>;
  /** Fecha o aviso. */
  dismiss(): void;
}

export interface ExportStoreDeps {
  render(template: EditxTemplate, pageId: string): Promise<PagePng>;
  download(fileName: string, bytes: Uint8Array<ArrayBuffer>): void;
}

/** Cria o store de exportar do documento aberto. */
export function createExportStore(
  document: StoreApi<DocumentState>,
  csv: StoreApi<CsvState>,
  deps: ExportStoreDeps,
): StoreApi<ExportState> {
  return createStore<ExportState>()((set, get) => ({
    status: { kind: 'idle' },
    exportPage: async () => {
      if (get().status.kind === 'working') return;
      // Tudo lido ANTES de esperar: o arquivo e o nome são os da tela no clique, mesmo que se edite durante a geração.
      const { template, pageId } = document.getState();
      const csvState = csv.getState();
      const page = template.pages.find((candidate) => candidate.id === pageId);
      if (page === undefined) return;
      const table = csvState.preview ? currentCsv(template, csvState) : null;
      const data = table === null ? null : { table, row: csvState.row };
      const fileName = `${pageFileName(template, page, data)}.png`;
      set({ status: { kind: 'working' } });
      try {
        const { bytes, problems } = await deps.render(previewTemplate(template, csvState), pageId);
        deps.download(fileName, bytes);
        set({
          status: problems.length === 0 ? { kind: 'idle' } : { kind: 'done', fileName, problems },
        });
      } catch (error) {
        console.error(error);
        set({ status: { kind: 'failed' } });
      }
    },
    dismiss: () => {
      if (get().status.kind !== 'working') set({ status: { kind: 'idle' } });
    },
  }));
}
