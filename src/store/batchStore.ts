/**
 * batchStore.ts
 *
 * O andamento do lote (DEC-032): começar, acompanhar, cancelar e o resultado. Não conhece o navegador: o destino e quem
 * desenha chegam prontos, e o teste roda em Node.
 */

import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { planBatch, runBatch } from '../export/BatchGenerator';
import type { BatchOutput, BatchWarning } from '../export/BatchGenerator';
import type { BatchRenderer } from '../export/BatchRenderer';
import type { EditxTemplate } from '../template/TemplateSchema';
import { currentCsv } from './csvStore';
import type { CsvState } from './csvStore';
import type { DocumentState } from './documentStore';

export type BatchStatus =
  | { kind: 'idle' }
  | { kind: 'running'; done: number; total: number; cancelling: boolean }
  | { kind: 'done'; count: number; where: string; warnings: BatchWarning[] }
  /** Parou antes do fim; `kept`: quantos arquivos ficaram em `where` (no ZIP, nenhum). */
  | { kind: 'cancelled'; kept: number; where: string }
  | { kind: 'failed'; kept: number; where: string }
  /** O navegador não deixou gravar na pasta; nada começou. */
  | { kind: 'denied' };

export interface BatchState {
  status: BatchStatus;
  /** Gera um PNG por linha do CSV e página de dados, com o template e os dados de AGORA. Um lote por vez. */
  start(): Promise<void>;
  /** Para depois do arquivo em curso. */
  cancel(): void;
  /** Fecha o resultado. */
  dismiss(): void;
}

export interface BatchStoreDeps {
  /** Abre o destino; `null` se o usuário não deu permissão. */
  openOutput(): Promise<BatchOutput | null>;
  openRenderer(): BatchRenderer;
  /** O aviso em uma frase, para o `avisos.txt`. */
  describe(template: EditxTemplate, warning: BatchWarning): string;
}

/** A lista de avisos em arquivo, junto dos PNG. Fim de linha do Windows, para o Bloco de Notas. */
function warningsFile(sentences: { sentence: string; warning: BatchWarning }[]): string {
  return sentences
    .flatMap(({ sentence, warning }) => [
      sentence,
      ...warning.files.map(({ fileName, line }) =>
        line === null ? `  ${fileName}` : `  linha ${line} no Excel: ${fileName}`,
      ),
      '',
    ])
    .join('\r\n');
}

/** Cria o store do lote do documento aberto. */
export function createBatchStore(
  document: StoreApi<DocumentState>,
  csv: StoreApi<CsvState>,
  deps: BatchStoreDeps,
): StoreApi<BatchState> {
  return createStore<BatchState>()((set, get) => ({
    status: { kind: 'idle' },
    start: async () => {
      if (get().status.kind === 'running') return;
      // Guardados agora: editar ou atualizar os dados durante o lote não muda os arquivos que faltam.
      const { template } = document.getState();
      const table = currentCsv(template, csv.getState());
      if (table === null) return;
      const { items } = planBatch(template, table);
      if (items.length === 0) return;

      const running = (done: number): void => {
        const { status } = get();
        const cancelling = status.kind === 'running' && status.cancelling;
        set({ status: { kind: 'running', done, total: items.length, cancelling } });
      };
      const cancelled = (): boolean => {
        const { status } = get();
        return status.kind === 'running' && status.cancelling;
      };
      let done = 0;
      let output: BatchOutput | null = null;
      let renderer: BatchRenderer | null = null;
      const kept = (): number => (output?.keepsPartial === true ? done : 0);
      running(0);
      try {
        output = await deps.openOutput();
        if (output === null) {
          set({ status: { kind: 'denied' } });
          return;
        }
        renderer = deps.openRenderer();
        const { render } = renderer;
        const warnings = await runBatch({
          template,
          table,
          items,
          render,
          output,
          cancelled,
          onProgress: (count) => {
            done = count;
            running(count);
          },
        });
        // Cancelar no último arquivo chega tarde: está tudo pronto, e jogar fora seria pior.
        if (done < items.length) {
          set({ status: { kind: 'cancelled', kept: kept(), where: output.label } });
          return;
        }
        if (warnings.length > 0) {
          const sentences = warnings.map((warning) => ({
            sentence: deps.describe(template, warning),
            warning,
          }));
          await output.write('avisos.txt', warningsFile(sentences));
        }
        await output.close();
        set({ status: { kind: 'done', count: done, where: output.label, warnings } });
      } catch (error) {
        console.error(error);
        set({ status: { kind: 'failed', kept: kept(), where: output?.label ?? '' } });
      } finally {
        renderer?.dispose();
      }
    },
    cancel: () => {
      const { status } = get();
      if (status.kind === 'running') set({ status: { ...status, cancelling: true } });
    },
    dismiss: () => {
      if (get().status.kind !== 'running') set({ status: { kind: 'idle' } });
    },
  }));
}
