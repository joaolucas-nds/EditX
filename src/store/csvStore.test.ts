import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectData } from '../project/ProjectFiles';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { EditxTemplate } from '../template/TemplateSchema';
import { createCsvStore, currentCsv, previewTemplate } from './csvStore';
import { createEditorStores } from './documentStore';

const GOOD = 'nome;preco;arquivo_imagem;ativo\nCoca;9,99;coca.png;sim\n';

/** Um editor aberto numa pasta falsa; `disk` pode mudar durante o teste (um `Error` = leitura que falha). */
function open(disk: Record<string, string | Error>, sourceFile?: string) {
  const template: EditxTemplate = structuredClone(catalogoSimplesExample);
  delete template.csvMapping.sourceFile;
  if (sourceFile !== undefined) template.csvMapping.sourceFile = sourceFile;
  const files: Pick<ProjectData, 'read' | 'listCsv'> = {
    listCsv: async () => Object.keys(disk).sort(),
    read: async (path) => {
      const content = disk[path];
      if (content instanceof Error) throw content;
      return content === undefined ? null : new Blob([content]);
    },
  };
  const stores = createEditorStores(template);
  const csv = createCsvStore(stores.document, files);
  return {
    csv,
    files,
    document: () => stores.document.getState(),
    state: () => csv.getState(),
    data: () => currentCsv(stores.document.getState().template, csv.getState()),
    past: () => stores.history.getState().past.length,
  };
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('csvStore', () => {
  it('AD1: um CSV só entra direto, numa entrada de desfazer; desfazer solta os dados, refazer os devolve', async () => {
    const editor = open({ 'loja.csv': GOOD.replace('preco', 'Preço') });
    await editor.state().browse();
    expect(editor.data()?.rows).toEqual([['Coca', '9,99', 'coca.png', 'sim']]);
    expect(editor.document().template.csvMapping.sourceFile).toBe('loja.csv');
    expect(editor.past()).toBe(1);
    editor.document().undo();
    expect(editor.document().template.csvMapping.sourceFile).toBeUndefined();
    expect(editor.data()).toBeNull();
    editor.document().redo();
    expect(editor.data()?.fileName).toBe('loja.csv');
  });

  it('AD2: vários pedem a escolha; nenhum avisa', async () => {
    const editor = open({ 'b.csv': GOOD, 'a.csv': GOOD });
    await editor.state().browse();
    expect(editor.state().choices).toEqual(['a.csv', 'b.csv']);
    expect(editor.past()).toBe(0);
    await editor.state().load('b.csv');
    expect(editor.state().choices).toBeNull();
    expect(editor.data()?.fileName).toBe('b.csv');
    // Trocar de arquivo e desfazer: os dados lidos são do outro, então não valem.
    await editor.state().load('a.csv');
    editor.document().undo();
    expect(editor.document().template.csvMapping.sourceFile).toBe('b.csv');
    expect(editor.data()).toBeNull();

    const empty = open({});
    await empty.state().browse();
    expect(empty.state().problem).toEqual({ kind: 'none' });
  });

  it('AD3: reabrir com o mesmo CSV traz os dados sem mudar o documento; sem CSV, não lê nada', async () => {
    const editor = open({ 'loja.csv': GOOD }, 'loja.csv');
    const before = editor.document().template;
    await editor.state().refresh();
    expect(editor.data()?.rows).toHaveLength(1);
    expect(editor.document().template).toBe(before);
    expect(editor.past()).toBe(0);

    const none = open({ 'loja.csv': GOOD });
    await none.state().refresh();
    expect(none.state().loaded).toBeNull();
  });

  it('AD4: atualizar traz o que mudou no arquivo', async () => {
    const disk: Record<string, string> = { 'loja.csv': GOOD };
    const editor = open(disk, 'loja.csv');
    await editor.state().refresh();
    disk['loja.csv'] = GOOD.replace('9,99', '7,49');
    await editor.state().refresh();
    expect(editor.data()?.rows[0][1]).toBe('7,49');
  });

  it('AD5: arquivo que some, não abre ou é recusado avisa e mantém os dados de antes', async () => {
    const disk: Record<string, string | Error> = { 'loja.csv': GOOD };
    const editor = open(disk, 'loja.csv');
    await editor.state().refresh();
    const attempt = async (content?: string | Error) => {
      if (content === undefined) delete disk['loja.csv'];
      else disk['loja.csv'] = content;
      await editor.state().refresh();
      expect(editor.data()?.rows).toHaveLength(1);
      expect(editor.state().busy).toBe(false);
      return editor.state().problem;
    };
    expect(await attempt()).toEqual({ kind: 'not-found', fileName: 'loja.csv' });
    expect(await attempt(new Error('preso'))).toEqual({ kind: 'unreadable', fileName: 'loja.csv' });
    expect(await attempt('nome;nome\n')).toEqual({
      kind: 'duplicate-column',
      name: 'nome',
      fileName: 'loja.csv',
    });
    expect(await attempt(GOOD)).toBeNull();
  });

  it('AD6: a pasta que não se lista avisa; duas leituras ao mesmo tempo viram uma', async () => {
    const editor = open({ 'loja.csv': GOOD }, 'loja.csv');
    const read = vi.spyOn(editor.files, 'read');
    await Promise.all([editor.state().refresh(), editor.state().refresh()]);
    expect(read).toHaveBeenCalledTimes(1);
    vi.spyOn(editor.files, 'listCsv').mockRejectedValue(new Error('sem permissão'));
    await editor.state().browse();
    expect(editor.state().problem).toEqual({ kind: 'folder' });
  });
});

describe('a linha mostrada', () => {
  const rows = (...names: string[]) =>
    `nome;preco;arquivo_imagem;ativo\n${names.map((name) => `${name};1;;sim\n`).join('')}`;

  it('AD8: começa na primeira, não sai da tabela; atualizar fica na linha, outro arquivo recomeça', async () => {
    const disk: Record<string, string> = { 'a.csv': rows('A', 'B', 'C'), 'b.csv': rows('X', 'Y') };
    const editor = open(disk, 'a.csv');
    editor.state().showRow(2);
    expect(editor.state().row).toBe(0); // sem dados, nada a mostrar
    await editor.state().refresh();
    editor.state().showRow(99);
    expect(editor.state().row).toBe(2);
    editor.state().showRow(-1);
    expect(editor.state().row).toBe(0);
    editor.state().showRow(2);
    await editor.state().refresh();
    expect(editor.state().row).toBe(2);
    disk['a.csv'] = rows('A', 'B');
    await editor.state().refresh();
    expect(editor.state().row).toBe(1);
    await editor.state().load('b.csv');
    expect(editor.state().row).toBe(0);
    disk['b.csv'] = rows();
    await editor.state().refresh();
    expect(editor.state().row).toBe(0);
  });

  it('AD9: o canvas recebe a linha; com a prévia desligada ou sem dados, o template como ele é', async () => {
    const editor = open({ 'a.csv': rows('A', 'B') }, 'a.csv');
    const shown = () => previewTemplate(editor.document().template, editor.state());
    expect(shown()).toBe(editor.document().template);
    await editor.state().refresh();
    editor.state().showRow(1);
    expect(shown().pages[1].frames[0]).toMatchObject({ role: 'static', content: 'B' });
    editor.state().setPreview(false);
    expect(shown()).toBe(editor.document().template);
    // O documento não recebe o valor da linha.
    expect(editor.document().template.pages[1].frames[0]).toMatchObject({ role: 'data' });
    expect(editor.past()).toBe(0);
  });
});

describe('updateTemplate', () => {
  it('AD7: template que ficaria inválido lança e não muda nada', () => {
    const editor = open({});
    const before = editor.document().template;
    expect(() =>
      editor.document().updateTemplate('quebrar', (draft) => {
        draft.csvMapping.sourceFile = '../fora.csv';
      }),
    ).toThrow('sourceFile');
    expect(editor.document().template).toBe(before);
    expect(editor.past()).toBe(0);
    expect(editor.document().updateTemplate('nada', () => undefined)).toBe(false);
  });
});
