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
  /** Procura os `.csv` da pasta: com um, já o lê; com vários, pede a escolha. */
  browse(): Promise<void>;
  /** Lê o arquivo e liga as colunas dele às do template. */
  load(fileName: string): Promise<void>;
  /** Lê de novo o CSV do template (depois de salvar no Excel, ou ao abrir o projeto); sem CSV, não faz nada. */
  refresh(): Promise<void>;
  /** Fecha a escolha sem trocar de arquivo. */
  cancelChoice(): void;
}

/** Os dados do CSV que o template usa agora, ou `null` se ainda não foram lidos. */
export function currentCsv(
  template: EditxTemplate,
  state: Pick<CsvState, 'loaded'>,
): LoadedCsv | null {
  const { sourceFile } = template.csvMapping;
  return sourceFile !== undefined && state.loaded?.fileName === sourceFile ? state.loaded : null;
}

/** Cria o store dos dados do documento aberto, vazio. */
export function createCsvStore(
  document: StoreApi<DocumentState>,
  files: ProjectData,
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
      set({ loaded: { fileName, ...result.table } });
    };

    return {
      loaded: null,
      busy: false,
      choices: null,
      problem: null,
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
      cancelChoice: () => set({ choices: null }),
    };
  });
}
