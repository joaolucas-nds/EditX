/**
 * ProjectFiles.ts
 *
 * Contrato «bytes por caminho» para os arquivos do PROJETO — a pasta do `.editx` (DEC-019).
 * Quem desenha pede um caminho relativo ao `.editx` e recebe um `Blob`, sem saber se ele
 * veio de uma pasta escolhida pelo usuário, de um servidor ou, na F5, do disco via Tauri.
 */

import { normalizeProjectPath } from './ProjectPath';

/** Leitor dos arquivos de um projeto. */
export interface ProjectFiles {
  /**
   * Bytes do arquivo no caminho relativo ao `.editx`.
   *
   * @returns o arquivo, ou `null` se ele não existe ou o caminho é inválido (sai da pasta
   *   do projeto, ou aponta para a própria pasta)
   * @throws Error (promessa rejeitada) em falha de leitura que não é «não existe»
   */
  read(path: string): Promise<Blob | null>;
}

/** Os arquivos de um projeto com os dados dele: além de ler, sabe quais CSV e imagens existem (DEC-031, DEC-033). */
export interface ProjectData extends ProjectFiles {
  /** Os `.csv` da raiz do projeto, em ordem alfabética. */
  listCsv(): Promise<string[]>;
  /** As imagens do projeto, também nas subpastas, em ordem alfabética — menos o que `isHiddenPath` tira. */
  listImages(): Promise<string[]>;
  /**
   * Um leitor para muitas leituras seguidas (o lote): o que ele souber da pasta — a lista de nomes, para achar `coca.jpg`
   * em `Coca.JPG` — vale até o fim, em vez de ser refeito a cada arquivo que falta.
   */
  batchReader(): ProjectFiles;
}

/** O `fetch` mínimo que o `UrlProjectFiles` usa — injetável para teste. */
export type FetchLike = (url: string) => Promise<Response>;

/**
 * Projeto servido por URL: `read('imagens/x.png')` busca `<base>imagens/x.png`. Serve o
 * exemplo de `public/exemplo/` no `npm run dev` — NÃO é como o usuário abre um projeto
 * (DEC-019: ele escolhe a pasta).
 */
export class UrlProjectFiles implements ProjectData {
  private readonly base: string;
  private readonly fetchFn: FetchLike;
  private readonly csvFiles: readonly string[];
  private readonly imageFiles: readonly string[];

  /**
   * @param baseUrl - URL da pasta do projeto (ex.: `/exemplo/`); a barra final é acrescentada se faltar
   * @param fetchFn - padrão: o `fetch` global
   * @param csvFiles - os `.csv` do projeto: por URL não há como listar uma pasta
   * @param imageFiles - as imagens do projeto, pelo mesmo motivo
   */
  constructor(
    baseUrl: string,
    fetchFn: FetchLike = (url) => fetch(url),
    csvFiles: readonly string[] = [],
    imageFiles: readonly string[] = [],
  ) {
    this.base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    this.fetchFn = fetchFn;
    this.csvFiles = csvFiles;
    this.imageFiles = imageFiles;
  }

  async listCsv(): Promise<string[]> {
    return [...this.csvFiles];
  }

  async listImages(): Promise<string[]> {
    return [...this.imageFiles];
  }

  batchReader(): ProjectFiles {
    return this;
  }

  async read(path: string): Promise<Blob | null> {
    const normalized = normalizeProjectPath(path);
    if (normalized === null || normalized === '') return null;
    // Cada segmento codificado: nome com espaço ou acento vira URL válida.
    const url = this.base + normalized.split('/').map(encodeURIComponent).join('/');
    const response = await this.fetchFn(url);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Falha ao ler ${url}: HTTP ${response.status}.`);
    // Servidor de SPA (o do Vite) responde 200 com o index.html para arquivo que não existe.
    const type = response.headers.get('content-type') ?? '';
    if (type.startsWith('text/html')) return null;
    return response.blob();
  }
}
