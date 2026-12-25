/**
 * browserFolders.ts
 *
 * A ponte com o navegador para abrir uma pasta de projeto e baixar o `.editx` (DEC-019, DEC-030): o seletor de pasta do Chrome/Edge
 * (`showDirectoryPicker`), o `<input webkitdirectory>` dos outros, e a pasta recente guardada no IndexedDB com o pedido
 * de permissão para reabri-la. Só roda no navegador (sem teste em Node); a regra fica em `openProject.ts` e
 * `ProjectFolder.ts`. As APIs de pasta não estão no `lib: DOM` do TypeScript: os tipos mínimos estão aqui.
 */

import { DirectoryProjectFolder, FileListProjectFolder } from './ProjectFolder';
import type { DirectoryLike, ProjectFolder, RelativeFile } from './ProjectFolder';

/** A pasta do Chrome/Edge com o pedido de permissão (Chrome 122+: «permitir sempre»). */
interface PermittedDirectory extends DirectoryLike {
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
}

type PickerWindow = Window & {
  showDirectoryPicker?: (options: {
    id?: string;
    mode: 'readwrite';
  }) => Promise<PermittedDirectory>;
};

/** O navegador abre pasta com gravação? (Chrome/Edge sim; Firefox e Safari não — DEC-019.) */
export function canPickDirectory(): boolean {
  return typeof (window as PickerWindow).showDirectoryPicker === 'function';
}

/** O usuário fechou o seletor sem escolher: não é erro, é «nada». */
const isAbort = (error: unknown): boolean =>
  (error as { name?: unknown } | null)?.name === 'AbortError';

/**
 * Pede uma pasta ao usuário. Chrome/Edge: o seletor de pasta, com gravação, e a pasta vira a recente. Outros: o
 * `<input webkitdirectory>`, só leitura.
 *
 * @returns a pasta, ou `null` se o usuário cancelou.
 */
export async function pickFolder(): Promise<ProjectFolder | null> {
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (picker !== undefined) {
    try {
      const handle = await picker({ id: 'editx-projeto', mode: 'readwrite' });
      await saveRecent(handle).catch(() => undefined); // sem IndexedDB, só não lembra
      return new DirectoryProjectFolder(handle);
    } catch (error) {
      if (isAbort(error)) return null;
      throw error;
    }
  }
  return pickWithInput();
}

/** O `<input webkitdirectory>` escondido: resolve com a pasta, ou `null` se o usuário cancelou. */
function pickWithInput(): Promise<ProjectFolder | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.webkitdirectory = true;
    input.addEventListener('change', () => {
      const files = input.files;
      resolve(
        files && files.length > 0
          ? new FileListProjectFolder(files as unknown as ArrayLike<RelativeFile>)
          : null,
      );
    });
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

/** Baixa `text` como um arquivo: é como se salva sem pasta que grave (Firefox/Safari, e o exemplo). */
export function downloadText(fileName: string, text: string): void {
  // Tipo genérico: com `application/json` há navegador que acrescenta «.json» ao nome.
  downloadFile(fileName, text, 'application/octet-stream');
}

/** Entrega `content` ao usuário como o download `fileName`. */
export function downloadFile(fileName: string, content: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // O download começa depois do clique: soltar a URL na hora o cancelaria em alguns navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ------------------------------------------------------------------ a pasta recente (só Chrome/Edge)

const DB = 'editx';
const STORE = 'recent';
const KEY = 'folder';

/** Abre o banco do IndexedDB que guarda o handle da pasta recente. */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Uma operação no store da pasta recente. */
async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = run(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

/** Guarda a pasta como a recente (o handle vai inteiro para o IndexedDB; o navegador não guarda o caminho). */
function saveRecent(handle: PermittedDirectory): Promise<IDBValidKey> {
  return withStore('readwrite', (store) => store.put(handle, KEY));
}

/** O nome da pasta recente, para o botão «Reabrir» — ou `null` (nenhuma, navegador sem seletor, IndexedDB fora). */
export async function recentFolderName(): Promise<string | null> {
  if (!canPickDirectory()) return null;
  try {
    const handle = await withStore<PermittedDirectory | undefined>('readonly', (store) =>
      store.get(KEY),
    );
    return handle?.name ?? null;
  } catch {
    return null;
  }
}

/**
 * Reabre a pasta recente. Tem de vir de um clique: o pedido de permissão do navegador só aparece com um gesto do
 * usuário (Chrome 122+ oferece «permitir sempre», e aí não pergunta de novo).
 *
 * @returns a pasta, ou `null` se não há recente ou a permissão foi negada.
 */
export async function reopenRecent(): Promise<ProjectFolder | null> {
  const handle = await withStore<PermittedDirectory | undefined>('readonly', (store) =>
    store.get(KEY),
  ).catch(() => undefined);
  if (handle === undefined) return null;
  const state =
    (await handle.queryPermission({ mode: 'readwrite' })) === 'granted'
      ? 'granted'
      : await handle.requestPermission({ mode: 'readwrite' });
  return state === 'granted' ? new DirectoryProjectFolder(handle) : null;
}
