/**
 * ProjectFolder.ts
 *
 * A pasta de projeto aberta pelo usuário (DEC-019, DEC-030): lê arquivos por caminho (o contrato `ProjectFiles`) e
 * lista os `.editx` da raiz. Duas implementações — pela pasta do Chrome/Edge (`showDirectoryPicker`, grava) e pela
 * lista de arquivos do `<input webkitdirectory>` (Firefox/Safari, só lê). As duas trabalham sobre interfaces MÍNIMAS
 * declaradas aqui, não sobre os tipos do navegador: o TypeScript do projeto (`lib: DOM`) não tem o seletor de pasta
 * nem a iteração de pasta, e o teste em Node passa pastas falsas.
 */

import { normalizeProjectPath } from './ProjectPath';
import type { ProjectFiles } from './ProjectFiles';

/** A pasta de um projeto aberto. */
export interface ProjectFolder extends ProjectFiles {
  /** O nome da pasta, para a tela. */
  readonly name: string;
  /** Pode gravar o `.editx` (Chrome/Edge) ou só ler (Firefox/Safari)? */
  readonly writable: boolean;
  /** Os `.editx` da RAIZ da pasta, em ordem alfabética. */
  listEditx(): Promise<string[]>;
}

/** É um `.editx`? (A extensão em qualquer caixa.) */
export const isEditx = (name: string): boolean => /\.editx$/i.test(name);

/** O mínimo de um arquivo do `showDirectoryPicker` que o editor usa. */
export interface FileEntryLike {
  readonly kind: 'file';
  readonly name: string;
  getFile(): Promise<Blob>;
}

/** O mínimo de uma pasta do `showDirectoryPicker` que o editor usa. */
export interface DirectoryLike {
  readonly kind: 'directory';
  readonly name: string;
  getDirectoryHandle(name: string): Promise<DirectoryLike>;
  getFileHandle(name: string): Promise<FileEntryLike>;
  values(): AsyncIterable<DirectoryLike | FileEntryLike>;
}

/** «Não existe» ou «é pasta, não arquivo» (e o inverso): o arquivo pedido não está lá — vira `null`, não erro. */
function isMissing(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === 'NotFoundError' || name === 'TypeMismatchError';
}

/** Pasta aberta pelo `showDirectoryPicker` (Chrome/Edge): lê descendo pasta a pasta, e grava (DEC-019). */
export class DirectoryProjectFolder implements ProjectFolder {
  readonly writable = true;
  readonly handle: DirectoryLike;

  /** @param handle - a pasta escolhida (o `FileSystemDirectoryHandle` do navegador). */
  constructor(handle: DirectoryLike) {
    this.handle = handle;
  }

  get name(): string {
    return this.handle.name;
  }

  async read(path: string): Promise<Blob | null> {
    const normalized = normalizeProjectPath(path);
    if (normalized === null || normalized === '') return null;
    const parts = normalized.split('/');
    const file = parts.pop() as string;
    try {
      let dir = this.handle;
      for (const part of parts) dir = await dir.getDirectoryHandle(part);
      return await (await dir.getFileHandle(file)).getFile();
    } catch (error) {
      if (isMissing(error)) return null;
      throw error;
    }
  }

  async listEditx(): Promise<string[]> {
    const names: string[] = [];
    for await (const entry of this.handle.values()) {
      if (entry.kind === 'file' && isEditx(entry.name)) names.push(entry.name);
    }
    return names.sort((a, b) => a.localeCompare(b));
  }
}

/** O mínimo de um arquivo do `<input webkitdirectory>`: o caminho vem com a pasta escolhida na frente. */
export interface RelativeFile extends Blob {
  readonly name: string;
  readonly webkitRelativePath: string;
}

/**
 * Pasta escolhida pelo `<input webkitdirectory>` (Firefox/Safari, e o Chrome quando não há o seletor): o navegador
 * entrega TODOS os arquivos de uma vez, e só para ler (DEC-019).
 */
export class FileListProjectFolder implements ProjectFolder {
  readonly writable = false;
  readonly name: string;
  private readonly files = new Map<string, RelativeFile>();

  /** @param files - os arquivos do `input.files`, com `webkitRelativePath` como «Pasta/sub/x.png». */
  constructor(files: ArrayLike<RelativeFile>) {
    let root = '';
    for (const file of Array.from(files)) {
      const parts = file.webkitRelativePath.replace(/\\/g, '/').split('/');
      root ||= parts[0];
      const path = normalizeProjectPath(parts.slice(1).join('/'));
      if (path !== null && path !== '') this.files.set(path, file);
    }
    this.name = root;
  }

  async read(path: string): Promise<Blob | null> {
    const normalized = normalizeProjectPath(path);
    if (normalized === null || normalized === '') return null;
    return this.files.get(normalized) ?? null;
  }

  async listEditx(): Promise<string[]> {
    return [...this.files.keys()]
      .filter((path) => !path.includes('/') && isEditx(path))
      .sort((a, b) => a.localeCompare(b));
  }
}
