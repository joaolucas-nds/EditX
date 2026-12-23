/**
 * documentStore.ts
 *
 * O documento aberto no editor e as ações que o mudam (DEC-004, DEC-021). Toda mudança do
 * template passa por `edit`, que roda a receita com `produceWithPatches` do Immer e grava
 * os patches no `historyStore` — é o que faz desfazer e refazer valerem para qualquer ação,
 * presente ou futura. Página ativa e seleção NÃO entram no histórico. Os stores são de
 * `zustand/vanilla`: funcionam fora do React (e nos testes, em Node); o React lê com
 * `useStore` do `zustand`.
 */

import { applyPatches, current, enablePatches, produceWithPatches } from 'immer';
import type { Draft } from 'immer';
import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import { validateFrame } from '../template/FrameValidator';
import type { EditxTemplate } from '../template/TemplateSchema';
import { validateTemplate } from '../template/TemplateValidator';
import type { Frame, Transform } from '../types/frame.types';
import { createHistoryStore } from './historyStore';
import type { HistoryState } from './historyStore';
import { createSelectionStore } from './selectionStore';
import type { SelectionState } from './selectionStore';

enablePatches();

/** `Omit` que respeita uniões: tira as chaves de CADA tipo de frame, sem fundi-los. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/**
 * O que `setFrameProps` aceita (DEC-026): campos de algum tipo de frame, menos `id`, `type`,
 * `role` (trocar de papel muda a forma do frame) e `transform` (`setFrameTransform`). Campo
 * com valor `undefined` é APAGADO do frame (ex.: `fallback`).
 */
export type FrameProps = Partial<DistributiveOmit<Frame, 'id' | 'type' | 'role' | 'transform'>>;

/** Campos que `setFrameProps` recusa — ver `FrameProps`. */
const FIXED_FRAME_KEYS = ['id', 'type', 'role', 'transform'] as const;

export interface DocumentState {
  /** O template aberto — uma cópia do que foi carregado, nunca o objeto de quem chamou. */
  template: EditxTemplate;
  /** Página mostrada no canvas. */
  pageId: string;
  /**
   * Troca a página mostrada. Não entra no histórico; limpa a seleção.
   * @throws Error se a página não existe.
   */
  setPage(pageId: string): void;
  /**
   * Troca o `transform` de um frame — o que a seleção chama ao soltar um arraste. Valores
   * iguais aos atuais não mudam nada e não entram no histórico.
   * @throws Error se o frame não existe.
   */
  setFrameTransform(frameId: string, transform: Transform): void;
  /**
   * Troca o `transform` de vários frames numa entrada de desfazer só (DEC-024: mover em grupo,
   * alinhar, distribuir, empurrar). Rótulo padrão: o de `setFrameTransform` para um frame;
   * «mover N frames» (ou «redimensionar») para vários. `mergeKey`: ver `HistoryEntry`.
   * @throws Error se algum frame não existe — e aí nada muda.
   */
  setFrameTransforms(
    changes: Readonly<Record<string, Transform>>,
    options?: { label?: string; mergeKey?: string },
  ): void;
  /**
   * Muda campos de um frame (DEC-026): estilo, texto fixo, coluna, ajuste, cor, traço... Campo
   * com o MESMO conteúdo do atual não conta; nada mudando, nada entra no histórico. O frame
   * resultante passa pelo validador do `.editx` (`validateFrame`) antes de gravar. Rótulo
   * padrão: «editar <frame>».
   * @returns se o documento mudou.
   * @throws Error se o frame não existe, se `props` traz `id`, `type`, `role` ou
   *   `transform`, ou se o frame ficaria inválido — e aí nada muda.
   */
  setFrameProps(frameId: string, props: FrameProps, options?: { label?: string }): boolean;
  /**
   * `setFrameProps` em vários frames numa entrada de desfazer só (DEC-028: reordenar camadas muda o `zIndex` de vários).
   * Mesmas regras; frame sem mudança não conta, e nenhum mudando não entra no histórico. Rótulo padrão: «editar N frames».
   * @returns se o documento mudou.
   * @throws Error se algum frame não existe, traz campo proibido ou ficaria inválido — e aí nada muda.
   */
  setFramesProps(
    changes: Readonly<Record<string, FrameProps>>,
    options?: { label?: string },
  ): boolean;
  /**
   * Mudança que passa por várias partes do template (importar um CSV, religar uma coluna — DEC-031), numa entrada de
   * desfazer só. O resultado passa pelo validador do `.editx` antes de gravar; nada mudando, nada entra no histórico.
   * @param recipe - altera o template recebido no lugar (rascunho do Immer).
   * @returns se o documento mudou.
   * @throws Error se o template ficaria inválido — e aí nada muda.
   */
  updateTemplate(label: string, recipe: (draft: EditxTemplate) => void): boolean;
  /** Desfaz a última mudança do template. @returns `false` se não havia o que desfazer. */
  undo(): boolean;
  /** Refaz a última mudança desfeita. @returns `false` se não havia o que refazer. */
  redo(): boolean;
}

/** Os três stores de um editor aberto, ligados entre si. */
export interface EditorStores {
  document: StoreApi<DocumentState>;
  history: StoreApi<HistoryState>;
  selection: StoreApi<SelectionState>;
}

export interface EditorStoresOptions {
  /** Página inicial; padrão: a primeira do template. */
  pageId?: string;
  /** Quantas mudanças o histórico guarda; padrão: 100. */
  historyLimit?: number;
  /** Relógio das entradas do histórico (a janela de fusão); padrão: `Date.now`. Para teste. */
  now?: () => number;
}

/** Ids de frame são únicos no documento inteiro (o validador cobra), então basta procurar em todas as páginas. */
function hasFrame(template: EditxTemplate, frameId: string): boolean {
  return template.pages.some((page) => page.frames.some((frame) => frame.id === frameId));
}

/** O frame `frameId`, procurado em todas as páginas. */
function frameById(template: EditxTemplate, frameId: string): Frame | undefined {
  for (const page of template.pages) {
    const frame = page.frames.find((candidate) => candidate.id === frameId);
    if (frame !== undefined) return frame;
  }
  return undefined;
}

/**
 * Mesmo conteúdo, para valores de JSON (o `.editx`): objetos comparados campo a campo, chave com
 * `undefined` igual a chave ausente. Objeto novo com os mesmos valores não é mudança — para o
 * Immer seria, e viraria uma entrada de desfazer vazia.
 */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = (o: Record<string, unknown>) => Object.keys(o).filter((k) => o[k] !== undefined);
  const leftKeys = keys(left);
  return (
    leftKeys.length === keys(right).length && leftKeys.every((k) => sameValue(left[k], right[k]))
  );
}

/**
 * Cria os stores de um editor com `template` aberto. Guarda uma CÓPIA do template: o Immer
 * congela o estado depois da primeira mudança, e o objeto de quem chamou não deve mudar
 * nem congelar.
 *
 * @throws Error se `options.pageId` não existe no template, ou se ele não tem páginas.
 */
export function createEditorStores(
  template: EditxTemplate,
  options: EditorStoresOptions = {},
): EditorStores {
  const initial = structuredClone(template);
  const pageId = options.pageId ?? initial.pages[0]?.id;
  if (pageId === undefined || !initial.pages.some((page) => page.id === pageId)) {
    throw new Error(`A página "${String(pageId)}" não existe no template.`);
  }
  const history = createHistoryStore(options.historyLimit ?? 100);
  const now = options.now ?? Date.now;
  const selection = createSelectionStore();

  const document = createStore<DocumentState>()((set, get) => {
    /** Ponto ÚNICO de mudança do template: aplica a receita e grava os patches, se algo mudou. */
    const edit = (
      label: string,
      recipe: (draft: Draft<EditxTemplate>) => void,
      mergeKey?: string,
    ): void => {
      const [next, patches, inversePatches] = produceWithPatches(get().template, recipe);
      if (patches.length === 0) return;
      set({ template: next });
      history.getState().record({ label, patches, inversePatches, mergeKey, at: now() });
    };

    return {
      template: initial,
      pageId,
      setPage: (next) => {
        if (!get().template.pages.some((page) => page.id === next)) {
          throw new Error(`A página "${next}" não existe no template.`);
        }
        set({ pageId: next });
        selection.getState().clear();
      },
      setFrameTransform: (frameId, transform) => {
        get().setFrameTransforms({ [frameId]: transform });
      },
      setFrameTransforms: (changes, options = {}) => {
        const ids = Object.keys(changes);
        for (const frameId of ids) {
          if (!hasFrame(get().template, frameId)) {
            throw new Error(`O frame "${frameId}" não existe no template.`);
          }
        }
        // Rótulo do histórico: o tamanho mudou = redimensionar; só a posição = mover (DEC-023).
        const frames = get().template.pages.flatMap((page) => page.frames);
        const resized = ids.some((frameId) => {
          const before = frames.find((frame) => frame.id === frameId)?.transform;
          const after = changes[frameId];
          return (
            before !== undefined && (before.width !== after.width || before.height !== after.height)
          );
        });
        const verb = resized ? 'redimensionar' : 'mover';
        const label =
          options.label ??
          (ids.length === 1 ? `${verb} ${ids[0]}` : `${verb} ${ids.length} frames`);
        edit(
          label,
          (draft) => {
            for (const page of draft.pages) {
              for (const frame of page.frames) {
                const transform = changes[frame.id];
                // Campo por campo: valor igual não é mudança para o Immer; objeto novo seria.
                if (transform !== undefined) Object.assign(frame.transform, transform);
              }
            }
          },
          options.mergeKey,
        );
      },
      setFrameProps: (frameId, props, options = {}) =>
        get().setFramesProps({ [frameId]: props }, { label: options.label ?? `editar ${frameId}` }),
      setFramesProps: (changes, options = {}) => {
        const { template } = get();
        // Confere TUDO antes de mudar qualquer coisa: um frame inválido não deixa a metade gravada.
        const planned: [string, [string, unknown][]][] = [];
        for (const [frameId, props] of Object.entries(changes)) {
          const frame = frameById(template, frameId);
          if (frame === undefined) throw new Error(`O frame "${frameId}" não existe no template.`);
          for (const key of FIXED_FRAME_KEYS) {
            if (Object.hasOwn(props, key)) {
              throw new Error(`setFrameProps não muda "${key}" (frame "${frameId}").`);
            }
          }
          const current = frame as unknown as Record<string, unknown>;
          const fields = Object.entries(props).filter(
            ([key, value]) => !sameValue(current[key], value),
          );
          if (fields.length === 0) continue;
          const candidate: Record<string, unknown> = { ...current };
          for (const [key, value] of fields) {
            if (value === undefined) delete candidate[key];
            else candidate[key] = value;
          }
          const errors = validateFrame(candidate, Object.keys(template.textStyles));
          if (errors.length > 0) {
            throw new Error(
              `O frame "${frameId}" ficaria inválido: ${errors.map((e) => e.message).join(' ')}`,
            );
          }
          planned.push([frameId, fields]);
        }
        if (planned.length === 0) return false;
        const byId = new Map(planned);
        edit(options.label ?? `editar ${planned.length} frames`, (draft) => {
          for (const page of draft.pages) {
            for (const target of page.frames) {
              const fields = byId.get(target.id);
              if (fields === undefined) continue;
              // Só os campos que mudaram: os outros nem são tocados (nenhum patch à toa).
              const record = target as unknown as Record<string, unknown>;
              for (const [key, value] of fields) {
                if (value === undefined) delete record[key];
                else record[key] = value;
              }
            }
          }
        });
        return true;
      },
      updateTemplate: (label, recipe) => {
        const before = get().template;
        edit(label, (draft) => {
          recipe(draft);
          // `current`: o validador lê o resultado, não o rascunho. Lançar aqui descarta a receita inteira.
          const result = validateTemplate(current(draft));
          if (!result.ok) {
            throw new Error(
              `O template ficaria inválido: ${result.errors.map((e) => e.message).join(' ')}`,
            );
          }
        });
        return get().template !== before;
      },
      undo: () => {
        const entry = history.getState().takeUndo();
        if (entry === undefined) return false;
        set({ template: applyPatches(get().template, entry.inversePatches) });
        return true;
      },
      redo: () => {
        const entry = history.getState().takeRedo();
        if (entry === undefined) return false;
        set({ template: applyPatches(get().template, entry.patches) });
        return true;
      },
    };
  });

  return { document, history, selection };
}
