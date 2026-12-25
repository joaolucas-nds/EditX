import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BatchOutput } from '../export/BatchGenerator';
import type { PagePng } from '../export/PageExporter';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { describeWarning } from '../ui/batchText';
import { createBatchStore } from './batchStore';
import { createCsvStore } from './csvStore';
import { createEditorStores } from './documentStore';

const CSV =
  'nome;preco;arquivo_imagem;ativo\nCoca;9,9;c.png;sim\nCafé;consulte;x.png;sim\nPão;5;p.png;sim\n';
const PNG: PagePng = { bytes: new Uint8Array(1), problems: [] };

/** Um editor com o CSV lido; `keepsPartial` diz se o destino é a pasta (sim) ou o ZIP. */
async function open(keepsPartial = true) {
  const stores = createEditorStores(catalogoSimplesExample);
  const csv = createCsvStore(stores.document, {
    read: async () => new Blob([CSV]),
    listCsv: async () => ['produtos.csv'],
  });
  await csv.getState().refresh();
  const written = new Map<string, Uint8Array | string>();
  const output = {
    label: 'gerados\\hoje',
    keepsPartial,
    write: vi.fn<BatchOutput['write']>(async (name, content) => void written.set(name, content)),
    close: vi.fn(async () => undefined),
  };
  const renderer = { render: vi.fn(async () => PNG), dispose: vi.fn() };
  const openOutput = vi.fn<() => Promise<BatchOutput | null>>(async () => output);
  const batch = createBatchStore(stores.document, csv, {
    openOutput,
    openRenderer: () => renderer,
    describe: describeWarning,
  });
  return {
    stores,
    csv,
    batch,
    written,
    output,
    renderer,
    openOutput,
    state: () => batch.getState(),
  };
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('batchStore', () => {
  it('AN1: gera tudo, grava a lista de avisos com a linha do Excel, e encerra o Worker', async () => {
    const editor = await open();
    await editor.state().start();
    expect([...editor.written.keys()]).toEqual([
      'Capa.png',
      'Coca-R$ 9,90.png',
      'Café-consulte.png',
      'Pão-R$ 5,00.png',
      'avisos.txt',
    ]);
    expect(editor.written.get('avisos.txt')).toBe(
      'Preço: o valor saiu como está escrito, sem formato.\r\n  linha 3 no Excel: Café-consulte.png\r\n',
    );
    expect(editor.state().status).toMatchObject({ kind: 'done', count: 4, where: 'gerados\\hoje' });
    expect(editor.output.close).toHaveBeenCalledTimes(1);
    expect(editor.renderer.dispose).toHaveBeenCalledTimes(1);
  });

  it('AN2: sem aviso não há avisos.txt; sem CSV, nada começa', async () => {
    const editor = await open();
    editor.stores.document.getState().updateTemplate('sem formato', (draft) => {
      for (const column of draft.csvMapping.columns) column.format = null;
    });
    await editor.state().start();
    expect(editor.written.has('avisos.txt')).toBe(false);
    editor.state().dismiss();
    editor.stores.document.getState().updateTemplate('sem csv', (draft) => {
      delete draft.csvMapping.sourceFile;
    });
    await editor.state().start();
    expect(editor.openOutput).toHaveBeenCalledTimes(1);
    expect(editor.state().status).toEqual({ kind: 'idle' });
  });

  it('AN3: cancelar para depois do arquivo em curso; na pasta diz quantos ficaram, no ZIP nenhum', async () => {
    for (const [keepsPartial, kept] of [
      [true, 2],
      [false, 0],
    ] as const) {
      const editor = await open(keepsPartial);
      editor.renderer.render.mockImplementation(async () => {
        if (editor.renderer.render.mock.calls.length === 2) editor.state().cancel();
        return PNG;
      });
      await editor.state().start();
      expect(editor.state().status).toEqual({ kind: 'cancelled', kept, where: 'gerados\\hoje' });
      expect(editor.output.close).not.toHaveBeenCalled();
      expect(editor.renderer.dispose).toHaveBeenCalledTimes(1);
    }
  });

  it('AN4: cancelar no último arquivo chega tarde: está tudo pronto', async () => {
    const editor = await open(false);
    editor.renderer.render.mockImplementation(async () => {
      if (editor.renderer.render.mock.calls.length === 4) editor.state().cancel();
      return PNG;
    });
    await editor.state().start();
    expect(editor.state().status.kind).toBe('done');
    expect(editor.output.close).toHaveBeenCalledTimes(1);
  });

  it('AN5: permissão negada não começa; falha no meio diz quantos ficaram e encerra o Worker', async () => {
    const denied = await open();
    denied.openOutput.mockResolvedValue(null);
    await denied.state().start();
    expect(denied.state().status).toEqual({ kind: 'denied' });
    expect(denied.renderer.render).not.toHaveBeenCalled();

    const full = await open();
    full.output.write.mockImplementationOnce(async () => undefined);
    full.output.write.mockRejectedValueOnce(new Error('disco cheio'));
    await full.state().start();
    expect(full.state().status).toEqual({ kind: 'failed', kept: 1, where: 'gerados\\hoje' });
    expect(full.renderer.dispose).toHaveBeenCalledTimes(1);
  });

  it('AN6: um lote por vez, com o template de quando começou', async () => {
    const editor = await open();
    const first = editor.state().start();
    editor.stores.document.getState().setPage('page-produto');
    editor.stores.document
      .getState()
      .setFrameProps('frame-titulo-capa', { content: 'Mudou no meio' });
    await editor.state().start();
    await first;
    expect(editor.openOutput).toHaveBeenCalledTimes(1);
    const [[cover]] = editor.renderer.render.mock.calls as unknown as [
      [{ pages: { frames: unknown[] }[] }],
    ];
    expect(cover.pages[0].frames[0]).toMatchObject({ content: 'Ofertas de Verão' });
  });
});
