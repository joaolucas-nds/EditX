import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PagePng } from '../export/PageExporter';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { EditxTemplate } from '../template/TemplateSchema';
import { createCsvStore } from './csvStore';
import { createEditorStores } from './documentStore';
import { createExportStore } from './exportStore';

const CSV = 'nome;preco;arquivo_imagem;ativo\nCoca;9,9;coca.png;sim\nPão;5;pao.png;sim\n';
const PNG: PagePng = { bytes: new Uint8Array([1]), problems: [] };

/** Um editor na página de produto, com o CSV lido. */
async function open(render = async (): Promise<PagePng> => PNG) {
  const stores = createEditorStores(catalogoSimplesExample, { pageId: 'page-produto' });
  const csv = createCsvStore(stores.document, {
    read: async () => new Blob([CSV]),
    listCsv: async () => ['produtos.csv'],
  });
  await csv.getState().refresh();
  const rendered: { template: EditxTemplate; pageId: string }[] = [];
  const downloads: string[] = [];
  const exporter = createExportStore(stores.document, csv, {
    render: (template, pageId) => {
      rendered.push({ template, pageId });
      return render();
    },
    download: (fileName) => downloads.push(fileName),
  });
  return { stores, csv, exporter, rendered, downloads, state: () => exporter.getState() };
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('exportStore', () => {
  it('AJ1: exporta a linha da tela, com o nome dela, e não avisa quando sai tudo certo', async () => {
    const editor = await open();
    editor.csv.getState().showRow(1);
    await editor.state().exportPage();
    expect(editor.downloads).toEqual(['Pão-R$ 5,00.png']);
    expect(editor.rendered[0].pageId).toBe('page-produto');
    expect(editor.rendered[0].template.pages[1].frames[0]).toMatchObject({ content: 'Pão' });
    expect(editor.state().status).toEqual({ kind: 'idle' });
  });

  it('AJ2: com a prévia desligada sai o template como está na tela, com o nome da página', async () => {
    const editor = await open();
    editor.csv.getState().setPreview(false);
    await editor.state().exportPage();
    expect(editor.downloads).toEqual(['Produto.png']);
    expect(editor.rendered[0].template.pages[1].frames[0]).toMatchObject({ role: 'data' });
  });

  it('AJ3: o que ficou de fora é avisado com o nome do arquivo; fechar limpa', async () => {
    const problems = [{ frameId: 'frame-foto-produto', kind: 'fallback' as const }];
    const editor = await open(async () => ({ ...PNG, problems }));
    await editor.state().exportPage();
    expect(editor.downloads).toHaveLength(1);
    expect(editor.state().status).toEqual({ kind: 'done', fileName: 'Coca-R$ 9,90.png', problems });
    editor.state().dismiss();
    expect(editor.state().status).toEqual({ kind: 'idle' });
  });

  it('AJ4: falha avisa, não baixa nada, e dá para tentar de novo', async () => {
    const render = vi
      .fn<() => Promise<PagePng>>()
      .mockRejectedValueOnce(new Error('grande demais'));
    render.mockResolvedValue(PNG);
    const editor = await open(render);
    await editor.state().exportPage();
    expect(editor.state().status).toEqual({ kind: 'failed' });
    expect(editor.downloads).toEqual([]);
    await editor.state().exportPage();
    expect(editor.downloads).toHaveLength(1);
  });

  it('AJ5: uma por vez, e com a linha de quando se clicou', async () => {
    const editor = await open();
    const first = editor.state().exportPage();
    editor.csv.getState().showRow(1);
    editor.state().dismiss();
    expect(editor.state().status).toEqual({ kind: 'working' });
    await editor.state().exportPage();
    await first;
    expect(editor.downloads).toEqual(['Coca-R$ 9,90.png']);
  });
});
