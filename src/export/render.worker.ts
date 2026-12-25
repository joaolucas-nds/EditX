/**
 * render.worker.ts
 *
 * O Web Worker do lote (DEC-007, DEC-032): recebe uma página pronta e as imagens dela, devolve o PNG. Codificar um A4 a 300
 * dpi leva cerca de 0,3 s; aqui isso não trava a tela. Quem organiza o lote é o `BatchGenerator`, na thread da tela.
 */

import type { ProjectFiles } from '../project/ProjectFiles';
import type { EditxTemplate } from '../template/TemplateSchema';
import { FontRegistry } from '../text/FontRegistry';
import { renderPagePng } from './PageExporter';
import type { PagePng } from './PageExporter';

export interface RenderRequest {
  template: EditxTemplate;
  pageId: string;
  /** Os arquivos que a página pede, pelo caminho; `null` = não existe. */
  images: Map<string, Blob | null>;
}

export type RenderResponse = { ok: true; png: PagePng } | { ok: false; message: string };

/** O mínimo do Worker que se usa aqui: o `lib: DOM` do projeto só descreve a página. */
interface WorkerScope {
  onmessage: ((event: MessageEvent<RenderRequest>) => void) | null;
  postMessage(message: RenderResponse, transfer: Transferable[]): void;
}
const scope = self as unknown as WorkerScope;

const fonts = new FontRegistry();

scope.onmessage = ({ data: { template, pageId, images } }) => {
  const files: ProjectFiles = { read: async (path) => images.get(path) ?? null };
  renderPagePng(template, pageId, {
    files,
    fonts,
    decode: async (blob) => {
      const source = await createImageBitmap(blob);
      return { width: source.width, height: source.height, source };
    },
    // Uma foto de câmera aberta ocupa dezenas de MB: esperar o coletor de lixo encheria a memória no meio do lote.
    release: (source) => source.close(),
  }).then(
    // Os bytes vão por transferência, não por cópia.
    (png) => scope.postMessage({ ok: true, png }, [png.bytes.buffer]),
    (error: unknown) =>
      scope.postMessage(
        { ok: false, message: error instanceof Error ? error.message : String(error) },
        [],
      ),
  );
};
