import { describe, expect, it } from 'vitest';
import { serializeTemplate } from '../template/TemplateSerializer';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { createProject, guessImageFolder, initialPageId, openFromFolder } from './openProject';
import { DirectoryProjectFolder, FileListProjectFolder } from './ProjectFolder';
import type { DirectoryLike, FileEntryLike, RelativeFile } from './ProjectFolder';

/** Erro com `name`, como os do navegador (`DOMException`). */
const domError = (name: string) => Object.assign(new Error(name), { name });

/** A data dos arquivos falsos ao abrir; cada gravação a avança. */
const OPENED_AT = 1000;

/**
 * Uma pasta falsa do `showDirectoryPicker`: `{ 'a.png': 'conteúdo', sub: { ... } }`. Gravar muda a árvore só no `close`,
 * como no navegador; o texto '!erro' falha no `write`.
 */
function fakeDir(name: string, tree: Record<string, unknown>): DirectoryLike {
  let modifiedAt = OPENED_AT;
  const file = (fileName: string): FileEntryLike => ({
    kind: 'file',
    name: fileName,
    getFile: async () =>
      Object.assign(new Blob([tree[fileName] as string]), { lastModified: modifiedAt }),
    createWritable: async () => {
      let pending = '';
      return {
        write: async (text) => {
          if (text === '!erro') throw domError('QuotaExceededError');
          pending = typeof text === 'string' ? text : new TextDecoder().decode(text);
        },
        close: async () => {
          tree[fileName] = pending;
          modifiedAt += 1;
        },
        abort: async () => undefined,
      };
    },
  });
  const dir: DirectoryLike = {
    kind: 'directory',
    name,
    getDirectoryHandle: async (child, options) => {
      if (tree[child] === undefined && options?.create === true) tree[child] = {};
      const value = tree[child];
      if (value === undefined) throw domError('NotFoundError');
      if (typeof value === 'string') throw domError('TypeMismatchError');
      return fakeDir(child, value as Record<string, unknown>);
    },
    getFileHandle: async (child, options) => {
      if (tree[child] === undefined && options?.create === true) tree[child] = '';
      const value = tree[child];
      if (value === undefined) throw domError('NotFoundError');
      if (typeof value !== 'string') throw domError('TypeMismatchError');
      if (value === '!erro') throw domError('NotReadableError');
      return file(child);
    },
    values: async function* () {
      for (const [child, value] of Object.entries(tree)) {
        yield typeof value === 'string'
          ? file(child)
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
      lastModified: OPENED_AT,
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

describe('gravar na pasta', () => {
  it('O8: grava por cima ou cria, e devolve a data nova; falha no meio mantém o arquivo antigo', async () => {
    const tree: Record<string, unknown> = { 'cat.editx': 'velho' };
    const folder = new DirectoryProjectFolder(fakeDir('P', tree));
    expect(await folder.write('cat.editx', 'novo')).toBe(OPENED_AT + 1);
    expect(tree['cat.editx']).toBe('novo');
    await expect(folder.write('cat.editx', '!erro')).rejects.toThrow('QuotaExceededError');
    expect(tree['cat.editx']).toBe('novo');
    await folder.write('outro.editx', 'x');
    expect(tree['outro.editx']).toBe('x');
  });

  it('O9: a permissão vem do navegador; sem pedido de permissão, pode gravar', async () => {
    const dir = fakeDir('P', {});
    expect(await new DirectoryProjectFolder(dir).requestWrite()).toBe(true);
    const asking = (state: PermissionState) =>
      new DirectoryProjectFolder({ ...dir, requestPermission: async () => state }).requestWrite();
    expect(await asking('granted')).toBe(true);
    expect(await asking('denied')).toBe(false);
    expect(await asking('prompt')).toBe(false);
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
    expect(one.kind === 'opened' && one.modifiedAt).toBe(OPENED_AT);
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

describe('createProject', () => {
  const now = new Date('2026-12-26T12:00:00Z');

  it('O16: grava um .editx com o nome da pasta, e abrir a pasta de novo devolve o mesmo projeto', async () => {
    const tree: Record<string, unknown> = { 'produtos.csv': 'nome', fotos: { 'a.png': 'A' } };
    const folder = new DirectoryProjectFolder(fakeDir('Ofertas da Semana', tree));
    const created = await createProject(folder, 'story', now);
    if (created.kind !== 'opened') throw new Error(created.kind);
    expect(created).toMatchObject({
      fileName: 'Ofertas da Semana.editx',
      modifiedAt: OPENED_AT + 1, // a data da gravação: salvar em seguida não acusa conflito
      template: {
        name: 'Ofertas da Semana',
        type: 'story',
        csvMapping: { imageBasePath: 'fotos' },
      },
    });
    expect(Object.keys(tree)).toEqual(['produtos.csv', 'fotos', 'Ofertas da Semana.editx']);
    expect(await openFromFolder(folder)).toMatchObject({
      kind: 'opened',
      template: created.template,
    });
  });

  it('O17: não grava por cima: se apareceu um .editx, abre o que está lá', async () => {
    const tree: Record<string, unknown> = { 'P.editx': EDITX };
    const result = await createProject(new DirectoryProjectFolder(fakeDir('P', tree)), 'post', now);
    expect(result).toMatchObject({ kind: 'opened', template: { id: catalogoSimplesExample.id } });
    expect(tree).toEqual({ 'P.editx': EDITX });
  });

  it('O18: permissão negada não cria nada; falha na gravação lança', async () => {
    const tree: Record<string, unknown> = {};
    const dir = { ...fakeDir('P', tree), requestPermission: async () => 'denied' as const };
    expect(await createProject(new DirectoryProjectFolder(dir), 'post', now)).toEqual({
      kind: 'denied',
    });
    expect(tree).toEqual({});
    const broken = new DirectoryProjectFolder(fakeDir('P', {}));
    broken.write = async () => {
      throw domError('QuotaExceededError');
    };
    await expect(createProject(broken, 'post', now)).rejects.toThrow('QuotaExceededError');
  });

  it('O19: na pasta que só lê, abre sem gravar; nome de pasta que não serve de arquivo é trocado', async () => {
    const folder = new FileListProjectFolder(relFiles({ 'Loja/produtos.csv': '' }));
    expect(await createProject(folder, 'a4-portrait', now)).toMatchObject({
      kind: 'opened',
      fileName: 'Loja.editx',
      modifiedAt: now.getTime(),
    });
    const root = new DirectoryProjectFolder(fakeDir('', {}));
    expect(await createProject(root, 'post', now)).toMatchObject({ fileName: 'projeto.editx' });
  });

  it('O20: as fotos: a pasta com mais imagens; no empate, a raiz', () => {
    expect(guessImageFolder([])).toBe('.');
    expect(guessImageFolder(['logo.png', 'fotos/a.jpg', 'fotos/b.jpg'])).toBe('fotos');
    expect(guessImageFolder(['fotos/a.jpg', 'logo.png'])).toBe('.');
    expect(guessImageFolder(['img/2026/a.jpg'])).toBe('img/2026');
  });
});

describe('listCsv', () => {
  it('O10: lista só os .csv da raiz, em ordem, nas duas pastas', async () => {
    const tree = { 'z.csv': '', 'A.CSV': '', 'cat.editx': '', velhos: { 'x.csv': '' } };
    expect(await new DirectoryProjectFolder(fakeDir('P', tree)).listCsv()).toEqual([
      'A.CSV',
      'z.csv',
    ]);
    const files = relFiles({ 'P/z.csv': '', 'P/A.CSV': '', 'P/cat.editx': '', 'P/v/x.csv': '' });
    expect(await new FileListProjectFolder(files).listCsv()).toEqual(['A.CSV', 'z.csv']);
  });
});

describe('listImages', () => {
  it('O14: as imagens da pasta e das subpastas, em ordem, sem os gerados e os escondidos', async () => {
    const tree = {
      'logo.PNG': '',
      'cat.editx': '',
      imagens: {
        'foto-10.jpg': '',
        'foto-2.jpg': '',
        '._foto-2.jpg': '',
        velhas: { 'a.webp': '' },
      },
      Gerados: { '2026-12-25 10-00-00': { 'Coca.png': '' } },
      '.git': { 'x.png': '' },
      outra: { gerados: { 'minha.png': '' } },
    };
    const expected = [
      'imagens/foto-2.jpg',
      'imagens/foto-10.jpg',
      'imagens/velhas/a.webp',
      'logo.PNG',
      'outra/gerados/minha.png',
    ];
    expect(await new DirectoryProjectFolder(fakeDir('P', tree)).listImages()).toEqual(expected);
    const paths = [...expected].reverse();
    const extra = ['cat.editx', 'gerados/x/Coca.png', '.git/x.png', 'imagens/._foto-2.jpg'];
    const files = relFiles(Object.fromEntries([...paths, ...extra].map((p) => [`P/${p}`, ''])));
    expect(await new FileListProjectFolder(files).listImages()).toEqual(expected);
  });

  it('O15: a pasta dos gerados nem é aberta', async () => {
    const dir = fakeDir('P', { 'a.png': '' });
    const output: DirectoryLike = {
      ...fakeDir('gerados', {}),
      values: () => {
        throw new Error('abriu os gerados');
      },
    };
    const values = async function* () {
      yield* dir.values();
      yield output;
    };
    expect(await new DirectoryProjectFolder({ ...dir, values }).listImages()).toEqual(['a.png']);
  });
});

describe('a pasta dos arquivos gerados', () => {
  it('O12: cria as subpastas que faltam e grava texto e bytes nelas', async () => {
    const tree: Record<string, unknown> = {};
    const folder = new DirectoryProjectFolder(fakeDir('P', tree));
    const output = await folder.createOutput(['gerados', 'hoje']);
    await output.write('a.png', new TextEncoder().encode('bytes'));
    await output.write('avisos.txt', 'texto');
    const again = await folder.createOutput(['gerados', 'hoje']);
    await again.write('b.png', 'B');
    expect(tree).toEqual({
      gerados: { hoje: { 'a.png': 'bytes', 'avisos.txt': 'texto', 'b.png': 'B' } },
    });
  });
});

describe('leitor do lote', () => {
  it('O13: lista cada pasta uma vez só, por mais arquivos que faltem', async () => {
    const dir = fakeDir('P', {});
    let listings = 0;
    const images = fakeDir('imagens', { 'Coca.JPG': 'C' });
    const counted = (target: DirectoryLike): DirectoryLike => ({
      ...target,
      getDirectoryHandle: async (name) => {
        if (name !== 'imagens') throw domError('NotFoundError');
        return counted(images);
      },
      values: () => {
        listings += 1;
        return target === dir ? listOf(counted(images)) : images.values();
      },
    });
    const listOf = async function* (entry: DirectoryLike) {
      yield entry;
    };
    const reader = new DirectoryProjectFolder(counted(dir)).batchReader();
    expect(await (await reader.read('imagens/coca.jpg'))?.text()).toBe('C');
    for (const name of ['a', 'b', 'c']) expect(await reader.read(`imagens/${name}.jpg`)).toBeNull();
    expect(listings).toBe(2); // a raiz e a de imagens
  });
});

describe('nome de arquivo com outra caixa', () => {
  it('O11: vale nas duas pastas, também nas subpastas; o nome exato vem primeiro', async () => {
    const tree = { Imagens: { 'Coca.JPG': 'C', 'coca.jpg': 'c', 'Pão.png': 'P' } };
    const files = relFiles({
      'P/Imagens/Coca.JPG': 'C',
      'P/Imagens/coca.jpg': 'c',
      'P/Imagens/Pão.png': 'P',
    });
    for (const folder of [
      new DirectoryProjectFolder(fakeDir('P', tree)),
      new FileListProjectFolder(files),
    ]) {
      const read = async (path: string) => (await folder.read(path))?.text();
      expect(await read('Imagens/Coca.JPG')).toBe('C');
      expect(await read('Imagens/coca.jpg')).toBe('c');
      expect(await read('imagens/PÃO.PNG')).toBe('P');
      expect(await read('imagens/nao.png')).toBeUndefined();
      expect(await read('Imagens')).toBeUndefined();
    }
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
