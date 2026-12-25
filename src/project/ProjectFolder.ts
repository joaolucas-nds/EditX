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
import type { ProjectData } from './ProjectFiles';

/** Um arquivo da pasta: os bytes e quando mudou no disco (o `File` do navegador). */
export interface ProjectFile extends Blob {
  /** Data da última mudança (ms). */
  readonly lastModified: number;
}

/** A pasta de um projeto aberto. */
export interface ProjectFolder extends ProjectData {
  read(path: string): Promise<ProjectFile | null>;
  /** O nome da pasta, para a tela. */
  readonly name: string;
  /** Pode gravar o `.editx` (Chrome/Edge) ou só ler (Firefox/Safari)? */
  readonly writable: boolean;
  /** Os `.editx` da RAIZ da pasta, em ordem alfabética. */
  listEditx(): Promise<string[]>;
}

/** A pasta que grava (Chrome/Edge). */
export interface WritableFolder extends ProjectFolder {
  readonly writable: true;
  /**
   * Garante a permissão de gravar, pedindo-a se ela caiu (o navegador a retira de aba parada há muito tempo). O pedido só
   * aparece logo depois de um clique ou tecla.
   *
   * @returns se pode gravar.
   */
  requestWrite(): Promise<boolean>;
  /**
   * Grava um arquivo na RAIZ da pasta, criando-o se não existe. Tudo ou nada: o arquivo só é trocado no fim.
   *
   * @returns a data do arquivo gravado (`lastModified`).
   * @throws Error (promessa rejeitada) se a gravação falha — e aí o arquivo antigo fica como estava.
   */
  write(fileName: string, text: string): Promise<number>;
}

/** Esta pasta grava? */
export const isWritable = (folder: ProjectFolder): folder is WritableFolder => folder.writable;

/** É um `.editx`? (A extensão em qualquer caixa.) */
export const isEditx = (name: string): boolean => /\.editx$/i.test(name);

/** É um `.csv`? */
const isCsv = (name: string): boolean => /\.csv$/i.test(name);

/** O mínimo de um arquivo do `showDirectoryPicker` que o editor usa. */
export interface FileEntryLike {
  readonly kind: 'file';
  readonly name: string;
  getFile(): Promise<ProjectFile>;
  createWritable(): Promise<FileWriterLike>;
}

/** O mínimo da gravação de um arquivo: o navegador escreve à parte e só troca o arquivo no `close`. */
export interface FileWriterLike {
  write(text: string): Promise<void>;
  close(): Promise<void>;
  /** Desiste: o arquivo fica como estava. */
  abort(): Promise<void>;
}

/** O mínimo de uma pasta do `showDirectoryPicker` que o editor usa. */
export interface DirectoryLike {
  readonly kind: 'directory';
  readonly name: string;
  getDirectoryHandle(name: string): Promise<DirectoryLike>;
  getFileHandle(name: string, options?: { create: boolean }): Promise<FileEntryLike>;
  values(): AsyncIterable<DirectoryLike | FileEntryLike>;
  /** O pedido de permissão do Chrome/Edge; já dada, responde sem perguntar. */
  requestPermission?(options: { mode: 'readwrite' }): Promise<PermissionState>;
}

/** O nome como se compara quando o exato não existe: `Coca.JPG` e `coca.jpg` são o mesmo arquivo para o Windows. */
const nameKey = (name: string): string => name.normalize('NFC').toLowerCase();

/** «Não existe» ou «é pasta, não arquivo» (e o inverso): o arquivo pedido não está lá — vira `null`, não erro. */
function isMissing(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === 'NotFoundError' || name === 'TypeMismatchError';
}

/** Pasta aberta pelo `showDirectoryPicker` (Chrome/Edge): lê descendo pasta a pasta, e grava (DEC-019). */
export class DirectoryProjectFolder implements WritableFolder {
  readonly writable = true;
  readonly handle: DirectoryLike;

  /** @param handle - a pasta escolhida (o `FileSystemDirectoryHandle` do navegador). */
  constructor(handle: DirectoryLike) {
    this.handle = handle;
  }

  get name(): string {
    return this.handle.name;
  }

  async read(path: string): Promise<ProjectFile | null> {
    const normalized = normalizeProjectPath(path);
    if (normalized === null || normalized === '') return null;
    const parts = normalized.split('/');
    const file = parts.pop() as string;
    try {
      return await this.readExact(parts, file);
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
    // Só quando o nome exato falta: listar a pasta a cada leitura custaria caro.
    const found = await this.findIgnoringCase([...parts, file]);
    if (found === null) return null;
    return this.readExact(found.slice(0, -1), found[found.length - 1]);
  }

  private async readExact(folders: readonly string[], file: string): Promise<ProjectFile> {
    let dir = this.handle;
    for (const folder of folders) dir = await dir.getDirectoryHandle(folder);
    return (await dir.getFileHandle(file)).getFile();
  }

  /** O caminho com os nomes como estão no disco, sem diferenciar maiúsculas; `null` se não existe. */
  private async findIgnoringCase(parts: readonly string[]): Promise<string[] | null> {
    const found: string[] = [];
    let dir = this.handle;
    for (const [index, part] of parts.entries()) {
      const kind = index === parts.length - 1 ? 'file' : 'directory';
      let match: DirectoryLike | FileEntryLike | null = null;
      for await (const entry of dir.values()) {
        if (entry.kind === kind && nameKey(entry.name) === nameKey(part)) {
          match = entry;
          break;
        }
      }
      if (match === null) return null;
      found.push(match.name);
      if (match.kind === 'directory') dir = match;
    }
    return found;
  }

  async requestWrite(): Promise<boolean> {
    const state = await this.handle.requestPermission?.({ mode: 'readwrite' });
    return state === undefined || state === 'granted';
  }

  async write(fileName: string, text: string): Promise<number> {
    const entry = await this.handle.getFileHandle(fileName, { create: true });
    const writer = await entry.createWritable();
    try {
      await writer.write(text);
      await writer.close();
    } catch (error) {
      await writer.abort().catch(() => undefined); // o erro que interessa é o da gravação
      throw error;
    }
    return (await entry.getFile()).lastModified;
  }

  listEditx(): Promise<string[]> {
    return this.list(isEditx);
  }

  listCsv(): Promise<string[]> {
    return this.list(isCsv);
  }

  /** Os arquivos da raiz que `accept` aceita, em ordem alfabética. */
  private async list(accept: (name: string) => boolean): Promise<string[]> {
    const names: string[] = [];
    for await (const entry of this.handle.values()) {
      if (entry.kind === 'file' && accept(entry.name)) names.push(entry.name);
    }
    return names.sort((a, b) => a.localeCompare(b));
  }
}

/** O mínimo de um arquivo do `<input webkitdirectory>`: o caminho vem com a pasta escolhida na frente. */
export interface RelativeFile extends ProjectFile {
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
  /** Os mesmos arquivos pelo `nameKey` do caminho. */
  private readonly filesByKey = new Map<string, RelativeFile>();

  /** @param files - os arquivos do `input.files`, com `webkitRelativePath` como «Pasta/sub/x.png». */
  constructor(files: ArrayLike<RelativeFile>) {
    let root = '';
    for (const file of Array.from(files)) {
      const parts = file.webkitRelativePath.replace(/\\/g, '/').split('/');
      root ||= parts[0];
      const path = normalizeProjectPath(parts.slice(1).join('/'));
      if (path === null || path === '') continue;
      this.files.set(path, file);
      this.filesByKey.set(nameKey(path), file);
    }
    this.name = root;
  }

  async read(path: string): Promise<ProjectFile | null> {
    const normalized = normalizeProjectPath(path);
    if (normalized === null || normalized === '') return null;
    return this.files.get(normalized) ?? this.filesByKey.get(nameKey(normalized)) ?? null;
  }

  async listEditx(): Promise<string[]> {
    return this.list(isEditx);
  }

  async listCsv(): Promise<string[]> {
    return this.list(isCsv);
  }

  /** Os arquivos da raiz que `accept` aceita, em ordem alfabética. */
  private list(accept: (name: string) => boolean): string[] {
    return [...this.files.keys()]
      .filter((path) => !path.includes('/') && accept(path))
      .sort((a, b) => a.localeCompare(b));
  }
}
