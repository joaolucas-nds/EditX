import { describe, expect, it } from 'vitest';
import { serializeTemplate } from '../template/TemplateSerializer';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { initialPageId, openFromFolder } from './openProject';
import { DirectoryProjectFolder, FileListProjectFolder } from './ProjectFolder';
import type { DirectoryLike, FileEntryLike, RelativeFile } from './ProjectFolder';

/** Erro com `name`, como os do navegador (`DOMException`). */
const domError = (name: string) => Object.assign(new Error(name), { name });

/** Uma pasta falsa do `showDirectoryPicker`: `{ 'a.png': 'conteúdo', sub: { ... } }`. */
function fakeDir(name: string, tree: Record<string, unknown>): DirectoryLike {
  const file = (fileName: string, text: string): FileEntryLike => ({
    kind: 'file',
    name: fileName,
    getFile: async () => new Blob([text]),
  });
  const dir: DirectoryLike = {
    kind: 'directory',
    name,
    getDirectoryHandle: async (child) => {
      const value = tree[child];
      if (value === undefined) throw domError('NotFoundError');
      if (typeof value === 'string') throw domError('TypeMismatchError');
      return fakeDir(child, value as Record<string, unknown>);
    },
    getFileHandle: async (child) => {
      const value = tree[child];
      if (value === undefined) throw domError('NotFoundError');
      if (typeof value !== 'string') throw domError('TypeMismatchError');
      if (value === '!erro') throw domError('NotReadableError');
      return file(child, value);
    },
    values: async function* () {
      for (const [child, value] of Object.entries(tree)) {
        yield typeof value === 'string'
          ? file(child, value)
          : fakeDir(child, value as Record<string, unknown>);
      }
    },
  };
  return dir;
}

/** Arquivos como os do `<input webkitdirectory>`. */
const relFiles = (entries: Record<string, string>): RelativeFile[] =>
  Object.entries(entries).map(([path, text]) =>
    Object.assign(new Blob([text]), {
      name: path.split('/').pop() as string,
      webkitRelativePath: path,
    }),
  );

const EDITX = serializeTemplate(catalogoSimplesExample);

describe('DirectoryProjectFolder', () => {
  it('O1: lê descendo as pastas; o que falta, ou sai da pasta, é null; outro erro lança', async () => {
    const folder = new DirectoryProjectFolder(
      fakeDir('Catalogo', {
        'cat.editx': EDITX,
        imagens: { 'a.png': 'A', sub: { 'b.png': 'B' } },
        'ruim.png': '!erro',
      }),
    );
    expect(folder.name).toBe('Catalogo');
    expect(folder.writable).toBe(true);
    expect(await (await folder.read('./imagens/a.png'))?.text()).toBe('A');
    expect(await (await folder.read('imagens\\sub\\b.png'))?.text()).toBe('B');
    expect(await folder.read('imagens/nao.png')).toBeNull();
    expect(await folder.read('imagens')).toBeNull(); // é pasta
    expect(await folder.read('a.png/x')).toBeNull();
    expect(await folder.read('../fora.png')).toBeNull();
    expect(await folder.read('')).toBeNull();
    await expect(folder.read('ruim.png')).rejects.toThrow('NotReadableError');
  });

  it('O2: lista só os .editx da raiz, em ordem, com a extensão em qualquer caixa', async () => {
    const folder = new DirectoryProjectFolder(
      fakeDir('P', {
        'z.editx': '',
        'A.EDITX': '',
        'notas.txt': '',
        velhos: { 'antigo.editx': '' },
      }),
    );
    expect(await folder.listEditx()).toEqual(['A.EDITX', 'z.editx']);
  });
});

describe('FileListProjectFolder', () => {
  it('O3: tira o nome da pasta do caminho, lê por caminho relativo, lista a raiz e não grava', async () => {
    const folder = new FileListProjectFolder(
      relFiles({
        'Catalogo/cat.editx': EDITX,
        'Catalogo/imagens/a.png': 'A',
        'Catalogo/velhos/b.editx': '',
      }),
    );
    expect(folder.name).toBe('Catalogo');
    expect(folder.writable).toBe(false);
    expect(await (await folder.read('./imagens/a.png'))?.text()).toBe('A');
    expect(await folder.read('imagens/nao.png')).toBeNull();
    expect(await folder.read('../Catalogo/cat.editx')).toBeNull();
    expect(await folder.listEditx()).toEqual(['cat.editx']);
  });
});

describe('openFromFolder', () => {
  it('O4: nenhum .editx avisa; vários pedem a escolha', async () => {
    expect(
      await openFromFolder(new DirectoryProjectFolder(fakeDir('V', { 'a.png': 'A' }))),
    ).toEqual({
      kind: 'none',
    });
    expect(
      await openFromFolder(
        new DirectoryProjectFolder(fakeDir('V', { 'b.editx': EDITX, 'a.editx': EDITX })),
      ),
    ).toEqual({ kind: 'choose', fileNames: ['a.editx', 'b.editx'] });
  });

  it('O5: um .editx abre sozinho; o escolhido abre pelo nome', async () => {
    const one = await openFromFolder(
      new DirectoryProjectFolder(fakeDir('P', { 'cat.editx': EDITX })),
    );
    expect(one.kind === 'opened' && one.fileName).toBe('cat.editx');
    expect(one.kind === 'opened' && one.template).toEqual(catalogoSimplesExample);
    const two = new FileListProjectFolder(relFiles({ 'P/a.editx': EDITX, 'P/b.editx': '{}' }));
    expect((await openFromFolder(two, 'a.editx')).kind).toBe('opened');
  });

  it('O6: .editx inválido não abre — JSON quebrado ou fora do formato, com os erros do validador', async () => {
    const broken = await openFromFolder(
      new DirectoryProjectFolder(fakeDir('P', { 'x.editx': '{ nao' })),
    );
    expect(broken).toMatchObject({
      kind: 'invalid',
      fileName: 'x.editx',
      errors: [{ code: 'invalid-json' }],
    });
    const wrong = JSON.stringify({ ...catalogoSimplesExample, type: 'jornal' });
    const invalid = await openFromFolder(
      new DirectoryProjectFolder(fakeDir('P', { 'x.editx': wrong })),
    );
    expect(invalid.kind === 'invalid' && invalid.errors.map((e) => e.path)).toEqual(['$.type']);
  });
});

describe('initialPageId', () => {
  it('O7: a página pedida, se existe; senão, a primeira', () => {
    const first = catalogoSimplesExample.pages[0].id;
    const last = catalogoSimplesExample.pages[catalogoSimplesExample.pages.length - 1].id;
    expect(initialPageId(catalogoSimplesExample, last)).toBe(last);
    expect(initialPageId(catalogoSimplesExample, 'nao-existe')).toBe(first);
    expect(initialPageId(catalogoSimplesExample, null)).toBe(first);
  });
});
