/**
 * saveStore.ts
 *
 * Salvar o projeto aberto (DEC-030): onde o `.editx` mora, o que já foi salvo e o andamento. «Não salvo» compara o
 * CONTEÚDO do template com o do último salvamento, não a posição no histórico: o histórico junta e descarta entradas
 * (fusão das setas, limite de 100), e desfazer até o ponto salvo tem de voltar a «salvo». Não conhece o navegador: a
 * pasta e o download chegam prontos, e o teste roda em Node.
 */

import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import type { WritableFolder } from '../project/ProjectFolder';
import { serializeTemplate } from '../template/TemplateSerializer';
import type { EditxTemplate } from '../template/TemplateSchema';
import { sameValue } from './documentStore';
import type { DocumentState } from './documentStore';

/** Onde o projeto aberto é salvo. */
export interface SaveTarget {
  /** O nome do `.editx`. */
  fileName: string;
  /** A pasta que grava (Chrome/Edge), ou `null`: salvar baixa o arquivo (Firefox/Safari, e o exemplo). */
  folder: WritableFolder | null;
  /** A data do arquivo no disco quando foi aberto; `null` sem pasta. */
  modifiedAt: number | null;
}

/**
 * O andamento: `changed` = o arquivo mudou fora do editor, e nada foi gravado (o usuário decide); `denied` = o
 * navegador não deixou gravar; `failed` = qualquer outra falha.
 */
export type SaveStatus = 'idle' | 'saving' | 'changed' | 'denied' | 'failed';

export interface SaveState {
  fileName: string;
  /** Salvar baixa o arquivo em vez de gravar na pasta. */
  downloads: boolean;
  /** O template do último salvamento (ou o da abertura). */
  saved: EditxTemplate;
  status: SaveStatus;
  /** Salva; se o arquivo mudou no disco desde a abertura ou o último salvamento, não grava e avisa (`changed`). */
  save(): Promise<void>;
  /** Salva por cima do arquivo que mudou fora do editor. */
  overwrite(): Promise<void>;
  /** Fecha o aviso; o documento segue «não salvo». */
  dismiss(): void;
}

export interface SaveDeps {
  /** Entrega o arquivo ao usuário como download. */
  download(fileName: string, text: string): void;
  /** Relógio do `updatedAt`; padrão: `Date.now`. Para teste. */
  now?: () => number;
}

/** O documento tem mudança que não foi salva? */
export function isDirty(template: EditxTemplate, state: Pick<SaveState, 'saved'>): boolean {
  return !sameValue(template, state.saved);
}

/**
 * Salvar faria algo agora? Na pasta, só com mudança. No download, sempre: o usuário pode ter cancelado o anterior, e o
 * navegador não conta.
 */
export function canSave(
  template: EditxTemplate,
  state: Pick<SaveState, 'saved' | 'status' | 'downloads'>,
): boolean {
  return state.status !== 'saving' && (state.downloads || isDirty(template, state));
}

/** O navegador recusou a gravação (permissão negada, ou pedida sem um clique)? */
function isDenied(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === 'NotAllowedError' || name === 'SecurityError';
}

/** Cria o store de salvar do documento aberto, que nasce salvo. */
export function createSaveStore(
  document: StoreApi<DocumentState>,
  target: SaveTarget,
  deps: SaveDeps,
): StoreApi<SaveState> {
  const { fileName, folder } = target;
  const now = deps.now ?? Date.now;
  let modifiedAt = target.modifiedAt;

  return createStore<SaveState>()((set, get) => {
    const run = async (force: boolean): Promise<void> => {
      if (get().status === 'saving') return;
      // O que vai para o disco é o documento de AGORA: o que mudar durante a gravação segue «não salvo».
      const { template } = document.getState();
      if (!canSave(template, { ...get(), status: 'idle' })) {
        set({ status: 'idle' });
        return;
      }
      set({ status: 'saving' });
      try {
        // A data vai só para o arquivo: no documento ela seria uma mudança a desfazer.
        const text = serializeTemplate(
          isDirty(template, get())
            ? { ...template, updatedAt: new Date(now()).toISOString() }
            : template,
        );
        if (folder === null) {
          deps.download(fileName, text);
        } else {
          if (!(await folder.requestWrite())) {
            set({ status: 'denied' });
            return;
          }
          if (!force) {
            // Arquivo apagado ou renomeado lá fora não é conflito: gravar o cria de novo, sem perder nada.
            const onDisk = await folder.read(fileName);
            if (onDisk !== null && onDisk.lastModified !== modifiedAt) {
              set({ status: 'changed' });
              return;
            }
          }
          modifiedAt = await folder.write(fileName, text);
        }
        set({ status: 'idle', saved: template });
      } catch (error) {
        console.error(error);
        set({ status: isDenied(error) ? 'denied' : 'failed' });
      }
    };

    return {
      fileName,
      downloads: folder === null,
      saved: document.getState().template,
      status: 'idle',
      save: () => run(false),
      overwrite: () => run(true),
      dismiss: () => {
        if (get().status !== 'saving') set({ status: 'idle' });
      },
    };
  });
}
