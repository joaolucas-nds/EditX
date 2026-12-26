import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectFile, WritableFolder } from '../project/ProjectFolder';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { parseTemplate } from '../template/TemplateSerializer';
import type { EditxTemplate } from '../template/TemplateSchema';
import { createEditorStores } from './documentStore';
import { canSave, createSaveStore, isDirty } from './saveStore';

const FOTO = 'frame-foto-produto';
const FILE = 'cat.editx';
const NOW = Date.parse('2026-12-22T19:00:00.000Z');

/** Uma pasta falsa com um arquivo só; cada gravação avança a data dele. */
function fakeFolder(text = 'original') {
  const disk = { text: text as string | null, modifiedAt: 1000, writes: 0 };
  const folder: WritableFolder = {
    name: 'P',
    writable: true,
    listEditx: async () => [FILE],
    listCsv: async () => [],
    listImages: async () => [],
    batchReader: () => folder,
    createOutput: () => Promise.reject(new Error('salvar não cria pasta')),
    read: async () =>
      disk.text === null
        ? null
        : (Object.assign(new Blob([disk.text]), { lastModified: disk.modifiedAt }) as ProjectFile),
    requestWrite: async () => true,
    write: async (_name, next) => {
      disk.text = next;
      disk.modifiedAt += 1;
      disk.writes += 1;
      return disk.modifiedAt;
    },
  };
  return { disk, folder };
}

/** Um editor aberto com o exemplo: na pasta dada, ou (com `null`) no modo que baixa. */
function open(folder: WritableFolder | null) {
  const stores = createEditorStores(catalogoSimplesExample);
  const downloads: { fileName: string; text: string }[] = [];
  const save = createSaveStore(
    stores.document,
    { fileName: FILE, folder, modifiedAt: folder === null ? null : 1000 },
    { download: (fileName, text) => downloads.push({ fileName, text }), now: () => NOW },
  );
  const template = () => stores.document.getState().template;
  return {
    stores,
    save,
    downloads,
    template,
    /** Muda o documento: a foto vai para `x`. */
    move: (x: number) => {
      const frame = template()
        .pages.flatMap((page) => page.frames)
        .find((candidate) => candidate.id === FOTO);
      if (frame === undefined) throw new Error('o exemplo mudou');
      stores.document.getState().setFrameTransform(FOTO, { ...frame.transform, x });
    },
    dirty: () => isDirty(template(), save.getState()),
    can: () => canSave(template(), save.getState()),
  };
}

/** O template gravado no texto. */
function parsed(text: string | null): EditxTemplate {
  const result = parseTemplate(text ?? '');
  if (!result.ok) throw new Error('o texto gravado não abre');
  return result.template;
}

const domError = (name: string) => Object.assign(new Error(name), { name });

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('isDirty', () => {
  it('AA1: nasce salvo; mudar suja; desfazer até o ponto salvo limpa, e refazer suja de novo', () => {
    const editor = open(fakeFolder().folder);
    expect(editor.dirty()).toBe(false);
    expect(editor.can()).toBe(false);
    editor.move(1);
    expect(editor.dirty()).toBe(true);
    expect(editor.can()).toBe(true);
    editor.stores.document.getState().undo();
    expect(editor.dirty()).toBe(false);
    editor.stores.document.getState().redo();
    expect(editor.dirty()).toBe(true);
  });

  it('AA2: com o histórico cheio, desfazer tudo não volta à abertura — e segue não salvo', () => {
    const editor = open(fakeFolder().folder);
    for (let x = 1; x <= 101; x++) editor.move(x);
    while (editor.stores.document.getState().undo());
    expect(editor.stores.history.getState().past).toHaveLength(0);
    expect(editor.dirty()).toBe(true);
  });
});

describe('save na pasta', () => {
  it('AA3: grava o documento com o updatedAt de agora, sem mexer no documento nem no histórico', async () => {
    const { disk, folder } = fakeFolder();
    const editor = open(folder);
    editor.move(7);
    const before = editor.template();
    await editor.save.getState().save();
    expect(parsed(disk.text)).toEqual({ ...before, updatedAt: '2026-12-22T19:00:00.000Z' });
    expect(editor.template()).toBe(before);
    expect(editor.stores.history.getState().past).toHaveLength(1);
    expect(editor.save.getState().status).toBe('idle');
    expect(editor.dirty()).toBe(false);
  });

  it('AA4: sem mudança não grava; salvar duas vezes seguidas não acusa a própria gravação', async () => {
    const { disk, folder } = fakeFolder();
    const editor = open(folder);
    await editor.save.getState().save();
    expect(disk.writes).toBe(0);
    editor.move(1);
    await editor.save.getState().save();
    editor.move(2);
    await editor.save.getState().save();
    expect(disk.writes).toBe(2);
    expect(editor.save.getState().status).toBe('idle');
  });

  it('AA5: arquivo mudado fora do editor não é gravado; cancelar mantém, gravar por cima grava', async () => {
    const { disk, folder } = fakeFolder();
    const editor = open(folder);
    editor.move(1);
    disk.text = 'de fora';
    disk.modifiedAt = 5000;
    await editor.save.getState().save();
    expect(editor.save.getState().status).toBe('changed');
    expect(disk.text).toBe('de fora');
    editor.save.getState().dismiss();
    expect(editor.save.getState().status).toBe('idle');
    expect(editor.dirty()).toBe(true);
    await editor.save.getState().overwrite();
    expect(disk.writes).toBe(1);
    expect(editor.dirty()).toBe(false);
    // A gravação por cima vira a base da próxima.
    editor.move(2);
    await editor.save.getState().save();
    expect(disk.writes).toBe(2);
  });

  it('AA6: arquivo apagado lá fora é criado de novo, sem pergunta', async () => {
    const { disk, folder } = fakeFolder();
    const editor = open(folder);
    editor.move(1);
    disk.text = null;
    await editor.save.getState().save();
    expect(disk.writes).toBe(1);
    expect(editor.save.getState().status).toBe('idle');
  });

  it('AA7: permissão negada e falha de gravação avisam, e o documento segue não salvo', async () => {
    const { disk, folder } = fakeFolder();
    const editor = open(folder);
    editor.move(1);
    const attempt = async (over: Partial<WritableFolder>) => {
      const original = { ...folder };
      Object.assign(folder, over);
      await editor.save.getState().save();
      Object.assign(folder, original);
      return editor.save.getState().status;
    };
    expect(await attempt({ requestWrite: async () => false })).toBe('denied');
    expect(await attempt({ write: () => Promise.reject(domError('NotAllowedError')) })).toBe(
      'denied',
    );
    expect(await attempt({ write: () => Promise.reject(domError('QuotaExceededError')) })).toBe(
      'failed',
    );
    expect(disk.writes).toBe(0);
    expect(editor.dirty()).toBe(true);
    // E dá para tentar de novo.
    await editor.save.getState().save();
    expect(editor.save.getState().status).toBe('idle');
  });

  it('AA8: o que muda durante a gravação segue não salvo; o segundo salvar no meio não grava', async () => {
    const { disk, folder } = fakeFolder();
    const editor = open(folder);
    editor.move(1);
    const first = editor.save.getState().save();
    expect(editor.can()).toBe(false);
    editor.move(2);
    await editor.save.getState().save();
    await first;
    expect(disk.writes).toBe(1);
    expect(editor.dirty()).toBe(true);
  });
});

describe('save sem pasta que grave', () => {
  it('AA9: baixa o arquivo, também sem mudança (aí com a data que ele já tinha)', async () => {
    const editor = open(null);
    expect(editor.save.getState().downloads).toBe(true);
    expect(editor.can()).toBe(true);
    await editor.save.getState().save();
    expect(editor.downloads[0].fileName).toBe(FILE);
    expect(parsed(editor.downloads[0].text)).toEqual(catalogoSimplesExample);
    editor.move(3);
    await editor.save.getState().save();
    expect(parsed(editor.downloads[1].text).updatedAt).toBe('2026-12-22T19:00:00.000Z');
    expect(editor.dirty()).toBe(false);
  });
});
