/**
 * ProjectFolder.ts
 *
 * A pasta de projeto aberta pelo usuário (DEC-019, DEC-030): lê arquivos por caminho (o contrato `ProjectFiles`) e
 * lista os `.editx` da raiz. Duas implementações — pela pasta do Chrome/Edge (`showDirectoryPicker`, grava) e pela
 * lista de arquivos do `<input webkitdirectory>` (Firefox/Safari, só lê). As duas trabalham sobre interfaces MÍNIMAS
 * declaradas aqui, não sobre os tipos do navegador: o TypeScript do projeto (`lib: DOM`) não tem o seletor de pasta
 * nem a iteração de pasta, e o teste em Node passa pastas falsas.
 */

import { isHiddenPath, isImagePath, normalizeProjectPath } from './ProjectPath';
import type { ProjectData, ProjectFiles } from './ProjectFiles';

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
  /**
   * Cria (ou abre) uma subpasta e devolve quem grava nela.
   *
   * @param path - os nomes, da raiz para dentro: `['gerados', '2026-12-25 13-25-07']`
   */
  createOutput(path: readonly string[]): Promise<OutputFolder>;
}

/** Uma subpasta onde se gravam arquivos gerados. */
export interface OutputFolder {
  /** Grava um arquivo, por cima se já existe. Tudo ou nada, como o `write` da pasta. */
  write(fileName: string, content: FileContent): Promise<void>;
}

/** O que se grava num arquivo. */
export type FileContent = string | Uint8Array<ArrayBuffer>;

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
  write(content: FileContent): Promise<void>;
  close(): Promise<void>;
  /** Desiste: o arquivo fica como estava. */
  abort(): Promise<void>;
}

/** O mínimo de uma pasta do `showDirectoryPicker` que o editor usa. */
export interface DirectoryLike {
  readonly kind: 'directory';
  readonly name: string;
  getDirectoryHandle(name: string, options?: { create: boolean }): Promise<DirectoryLike>;
  getFileHandle(name: string, options?: { create: boolean }): Promise<FileEntryLike>;
  values(): AsyncIterable<DirectoryLike | FileEntryLike>;
  /** O pedido de permissão do Chrome/Edge; já dada, responde sem perguntar. */
  requestPermission?(options: { mode: 'readwrite' }): Promise<PermissionState>;
}

/** O nome como se compara quando o exato não existe: `Coca.JPG` e `coca.jpg` são o mesmo arquivo para o Windows. */
const nameKey = (name: string): string => name.normalize('NFC').toLowerCase();

/** Ordem alfabética, com `foto-2` antes de `foto-10`. */
const byPath = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true });

/** «Não existe» ou «é pasta, não arquivo» (e o inverso): o arquivo pedido não está lá — vira `null`, não erro. */
function isMissing(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === 'NotFoundError' || name === 'TypeMismatchError';
}

/** Grava `content` no arquivo `fileName` de `dir`, criando-o se não existe, e o devolve. */
async function writeFile(
  dir: DirectoryLike,
  fileName: string,
  content: FileContent,
): Promise<FileEntryLike> {
  const entry = await dir.getFileHandle(fileName, { create: true });
  const writer = await entry.createWritable();
  try {
    await writer.write(content);
    await writer.close();
  } catch (error) {
    await writer.abort().catch(() => undefined); // o erro que interessa é o da gravação
    throw error;
  }
  return entry;
}

/** O que há em cada pasta já listada, pelo `nameKey`; a chave é o caminho dela. */
type Listings = Map<string, Promise<Map<string, DirectoryLike | FileEntryLike>>>;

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

  read(path: string): Promise<ProjectFile | null> {
    return this.readWith(new Map(), path);
  }

  batchReader(): ProjectFiles {
    const listings: Listings = new Map();
    return { read: (path) => this.readWith(listings, path) };
  }

  private async readWith(listings: Listings, path: string): Promise<ProjectFile | null> {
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
    const found = await this.findIgnoringCase(listings, [...parts, file]);
    if (found === null) return null;
    return this.readExact(found.slice(0, -1), found[found.length - 1]);
  }

  private async readExact(folders: readonly string[], file: string): Promise<ProjectFile> {
    let dir = this.handle;
    for (const folder of folders) dir = await dir.getDirectoryHandle(folder);
    return (await dir.getFileHandle(file)).getFile();
  }

  /** O caminho com os nomes como estão no disco, sem diferenciar maiúsculas; `null` se não existe. */
  private async findIgnoringCase(
    listings: Listings,
    parts: readonly string[],
  ): Promise<string[] | null> {
    const found: string[] = [];
    let dir = this.handle;
    for (const [index, part] of parts.entries()) {
      const place = found.join('/');
      const listing = listings.get(place) ?? this.entriesByKey(dir);
      listings.set(place, listing);
      const match = (await listing).get(nameKey(part));
      if (match?.kind !== (index === parts.length - 1 ? 'file' : 'directory')) return null;
      found.push(match.name);
      if (match.kind === 'directory') dir = match;
    }
    return found;
  }

  /** O que há em `dir`, pelo `nameKey`; de nomes que só diferem na caixa, fica o primeiro. */
  private async entriesByKey(
    dir: DirectoryLike,
  ): Promise<Map<string, DirectoryLike | FileEntryLike>> {
    const entries = new Map<string, DirectoryLike | FileEntryLike>();
    for await (const entry of dir.values()) {
      const key = nameKey(entry.name);
      if (!entries.has(key)) entries.set(key, entry);
    }
    return entries;
  }

  async requestWrite(): Promise<boolean> {
    const state = await this.handle.requestPermission?.({ mode: 'readwrite' });
    return state === undefined || state === 'granted';
  }

  async write(fileName: string, text: string): Promise<number> {
    const entry = await writeFile(this.handle, fileName, text);
    return (await entry.getFile()).lastModified;
  }

  async createOutput(path: readonly string[]): Promise<OutputFolder> {
    let dir = this.handle;
    for (const name of path) dir = await dir.getDirectoryHandle(name, { create: true });
    return {
      write: async (fileName, content) => {
        await writeFile(dir, fileName, content);
      },
    };
  }

  listEditx(): Promise<string[]> {
    return this.list(isEditx);
  }

  listCsv(): Promise<string[]> {
    return this.list(isCsv);
  }

  async listImages(): Promise<string[]> {
    const paths: string[] = [];
    const walk = async (dir: DirectoryLike, prefix: string): Promise<void> => {
      for await (const entry of dir.values()) {
        const path = prefix + entry.name;
        // Antes de descer: a pasta dos gerados pode ter milhares de arquivos.
        if (isHiddenPath(path)) continue;
        if (entry.kind === 'directory') await walk(entry, `${path}/`);
        else if (isImagePath(entry.name)) paths.push(path);
      }
    };
    await walk(this.handle, '');
    return paths.sort(byPath);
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

  batchReader(): ProjectFiles {
    return this; // os nomes já estão todos aqui
  }

  async listEditx(): Promise<string[]> {
    return this.list(isEditx);
  }

  async listCsv(): Promise<string[]> {
    return this.list(isCsv);
  }

  async listImages(): Promise<string[]> {
    return [...this.files.keys()]
      .filter((path) => isImagePath(path) && !isHiddenPath(path))
      .sort(byPath);
  }

  /** Os arquivos da raiz que `accept` aceita, em ordem alfabética. */
  private list(accept: (name: string) => boolean): string[] {
    return [...this.files.keys()]
      .filter((path) => !path.includes('/') && accept(path))
      .sort((a, b) => a.localeCompare(b));
  }
}
