/**
 * csvStore.ts
 *
 * Os dados do CSV do projeto aberto (DEC-031): qual arquivo, as linhas e o que deu errado. Os dados NÃO entram no
 * `.editx` nem no desfazer; o nome do arquivo e a ligação das colunas entram, numa entrada só. Desfazer a importação
 * tira o nome do template, e `currentCsv` deixa de devolver os dados sem ninguém precisar apagá-los.
 */

import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { applyCsv } from '../csv/ColumnMapper';
import { decodeCsv, parseCsv } from '../csv/CsvParser';
import type { CsvProblem, CsvTable } from '../csv/CsvParser';
import type { ProjectData } from '../project/ProjectFiles';
import type { EditxTemplate } from '../template/TemplateSchema';
import { renderRow } from '../template/TemplateRenderer';
import type { DocumentState } from './documentStore';

/** Um CSV carregado. */
export interface LoadedCsv extends CsvTable {
  fileName: string;
}

/** Por que não há dados novos. */
export type ImportProblem =
  /** Nenhum `.csv` na raiz da pasta. */
  | { kind: 'none' }
  /** A pasta não se deixou listar (permissão perdida, pasta movida). */
  | { kind: 'folder' }
  /** O arquivo não está (mais) na pasta. */
  | { kind: 'not-found'; fileName: string }
  /** O navegador não conseguiu ler: preso por outro programa, ou mudado desde que a pasta foi aberta (Firefox/Safari). */
  | { kind: 'unreadable'; fileName: string }
  | (CsvProblem & { fileName: string });

export interface CsvState {
  /** O último CSV lido com sucesso; use `currentCsv` para saber se é o do template. */
  loaded: LoadedCsv | null;
  busy: boolean;
  /** Vários `.csv` na pasta: os nomes, para o usuário escolher. */
  choices: string[] | null;
  /** O que deu errado na última tentativa; os dados anteriores continuam. */
  problem: ImportProblem | null;
  /** O canvas mostra a linha `row` (`true`) ou os nomes das colunas (`false`). */
  preview: boolean;
  /** A linha mostrada: posição em `loaded.rows`. */
  row: number;
  /** Procura os `.csv` da pasta: com um, já o lê; com vários, pede a escolha. */
  browse(): Promise<void>;
  /** Lê o arquivo e liga as colunas dele às do template. */
  load(fileName: string): Promise<void>;
  /** Lê de novo o CSV do template (depois de salvar no Excel, ou ao abrir o projeto); sem CSV, não faz nada. */
  refresh(): Promise<void>;
  /** Mostra a linha `row`; fora da tabela, a mais próxima. */
  showRow(row: number): void;
  setPreview(preview: boolean): void;
  /** Fecha a escolha sem trocar de arquivo. */
  cancelChoice(): void;
}

/** A posição `row` dentro da tabela (0 se ela não tem linhas). */
const clampRow = (row: number, table: CsvTable): number =>
  Math.max(0, Math.min(row, table.rows.length - 1));

/** Os dados do CSV que o template usa agora, ou `null` se ainda não foram lidos. */
export function currentCsv(
  template: EditxTemplate,
  state: Pick<CsvState, 'loaded'>,
): LoadedCsv | null {
  const { sourceFile } = template.csvMapping;
  return sourceFile !== undefined && state.loaded?.fileName === sourceFile ? state.loaded : null;
}

/** O template que o canvas mostra: com a linha escolhida, ou ele mesmo (sem dados, ou com a prévia desligada). */
export function previewTemplate(
  template: EditxTemplate,
  state: Pick<CsvState, 'loaded' | 'preview' | 'row'>,
): EditxTemplate {
  const data = currentCsv(template, state);
  return data === null || !state.preview ? template : renderRow(template, data, state.row);
}

/** Cria o store dos dados do documento aberto, vazio. */
export function createCsvStore(
  document: StoreApi<DocumentState>,
  files: Pick<ProjectData, 'read' | 'listCsv'>,
): StoreApi<CsvState> {
  return createStore<CsvState>()((set, get) => {
    /** Uma leitura por vez; falha inesperada vira o problema `failure`. */
    const run = async (failure: ImportProblem, task: () => Promise<void>): Promise<void> => {
      if (get().busy) return;
      set({ busy: true, problem: null, choices: null });
      try {
        await task();
      } catch (error) {
        console.error(error);
        set({ problem: failure });
      } finally {
        set({ busy: false });
      }
    };

    const read = async (fileName: string): Promise<void> => {
      const file = await files.read(fileName);
      if (file === null) {
        set({ problem: { kind: 'not-found', fileName } });
        return;
      }
      const text = decodeCsv(await file.arrayBuffer());
      const result = parseCsv(text, document.getState().template.csvMapping.delimiter);
      if (!result.ok) {
        set({ problem: { ...result.problem, fileName } });
        return;
      }
      document
        .getState()
        .updateTemplate(`importar ${fileName}`, (draft) => applyCsv(draft, fileName, result.table));
      const { loaded, row } = get();
      set({
        loaded: { fileName, ...result.table },
        // Atualizar fica na linha em que se estava; outro arquivo começa do começo.
        row: loaded?.fileName === fileName ? clampRow(row, result.table) : 0,
      });
    };

    return {
      loaded: null,
      busy: false,
      choices: null,
      problem: null,
      preview: true,
      row: 0,
      browse: async () => {
        let only: string | undefined;
        await run({ kind: 'folder' }, async () => {
          const names = await files.listCsv();
          if (names.length === 0) set({ problem: { kind: 'none' } });
          else if (names.length > 1) set({ choices: names });
          else only = names[0];
        });
        if (only !== undefined) await get().load(only);
      },
      load: (fileName) => run({ kind: 'unreadable', fileName }, () => read(fileName)),
      refresh: async () => {
        const { sourceFile } = document.getState().template.csvMapping;
        if (sourceFile !== undefined) await get().load(sourceFile);
      },
      showRow: (row) => {
        const { loaded } = get();
        if (loaded !== null) set({ row: clampRow(row, loaded) });
      },
      setPreview: (preview) => set({ preview }),
      cancelChoice: () => set({ choices: null }),
    };
  });
}
