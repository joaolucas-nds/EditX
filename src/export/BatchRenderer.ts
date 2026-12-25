/**
 * BatchRenderer.ts
 *
 * A ponte com o Web Worker do lote (DEC-032): lê as imagens da página, manda desenhar e espera o PNG. Só roda no navegador
 * (sem teste em Node).
 */

import { decodeImageInBrowser } from '../canvas/FrameImage';
import type { ProjectFiles } from '../project/ProjectFiles';
import type { EditxTemplate } from '../template/TemplateSchema';
import { FontRegistry } from '../text/FontRegistry';
import { renderPagePng } from './PageExporter';
import type { PagePng } from './PageExporter';
import type { RenderRequest, RenderResponse } from './render.worker';

export interface BatchRenderer {
  render(template: EditxTemplate, pageId: string): Promise<PagePng>;
  /** Encerra o Worker. */
  dispose(): void;
}

/** Os caminhos que os frames de imagem da página podem abrir. */
function imagePaths(template: EditxTemplate, pageId: string): string[] {
  const page = template.pages.find((candidate) => candidate.id === pageId);
  const paths = (page?.frames ?? []).flatMap((frame) =>
    frame.type === 'image' && frame.visible
      ? [frame.role === 'static' ? frame.src : undefined, frame.fallback]
      : [],
  );
  return [...new Set(paths.filter((path) => path !== undefined))];
}

/** Lê uma imagem; a que não se deixa ler conta como inexistente — o frame usa a substituta, e o lote avisa. */
async function readImage(files: ProjectFiles, path: string): Promise<Blob | null> {
  try {
    return await files.read(path);
  } catch (error) {
    console.error(`Falha ao ler ${path}:`, error);
    return null;
  }
}

/** Abre um Worker para um lote. Um pedido por vez. */
export function openBatchRenderer(files: ProjectFiles): BatchRenderer {
  const worker = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' });
  const fonts = new FontRegistry();

  const inWorker = (request: RenderRequest): Promise<PagePng> =>
    new Promise((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<RenderResponse>) => {
        if (data.ok) resolve(data.png);
        else reject(new Error(data.message));
      };
      // O próprio Worker não carregou, ou quebrou fora do pedido.
      worker.onerror = (event) => reject(new Error(event.message || 'O Web Worker falhou.'));
      worker.postMessage(request);
    });

  return {
    render: async (template, pageId) => {
      const paths = imagePaths(template, pageId);
      const images = new Map(
        await Promise.all(paths.map(async (path) => [path, await readImage(files, path)] as const)),
      );
      // O Worker não abre SVG (`createImageBitmap` o recusa): a página que tem um é desenhada aqui, como na tela.
      if ([...images.values()].some((blob) => blob?.type === 'image/svg+xml')) {
        const read = async (path: string): Promise<Blob | null> => images.get(path) ?? null;
        return renderPagePng(template, pageId, {
          files: { read },
          fonts,
          decode: decodeImageInBrowser,
        });
      }
      return inWorker({ template, pageId, images });
    },
    dispose: () => worker.terminate(),
  };
}
