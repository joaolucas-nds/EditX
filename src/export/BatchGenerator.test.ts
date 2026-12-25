import { describe, expect, it } from 'vitest';
import type { CsvTable } from '../csv/CsvParser';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import type { EditxTemplate } from '../template/TemplateSchema';
import { planBatch, runBatch } from './BatchGenerator';
import type { BatchRun } from './BatchGenerator';
import type { PageProblem } from './PageExporter';

const table: CsvTable = {
  headers: ['nome', 'preco', 'arquivo_imagem', 'ativo'],
  rows: [
    ['Coca', '9,9', 'coca.png', 'sim'],
    ['Velho', '1', '', 'não'],
    ['COCA', '9,9', '', 'sim'],
    ['Café', 'consulte', 'cafe.png', 'Sim'],
  ],
  lines: [2, 3, 5, 6],
  overflowing: [],
};

const copy = (): EditxTemplate => structuredClone(catalogoSimplesExample);

/** Roda o lote com quem desenha e quem guarda falsos. */
async function run(template: EditxTemplate, data = table, over: Partial<BatchRun> = {}) {
  const written: string[] = [];
  const rendered: EditxTemplate[] = [];
  const progress: number[] = [];
  const problems: Record<string, PageProblem[]> = {};
  const warnings = await runBatch({
    template,
    table: data,
    items: planBatch(template, data).items,
    render: async (page) => {
      rendered.push(page);
      return { bytes: new Uint8Array(1), problems: problems[page.pages[0].id] ?? [] };
    },
    output: {
      label: 'x',
      keepsPartial: true,
      write: async (fileName) => void written.push(fileName),
      close: async () => undefined,
    },
    onProgress: (done) => progress.push(done),
    cancelled: () => false,
    ...over,
  });
  return { warnings, written, rendered, progress };
}

describe('planBatch', () => {
  it('AM1: a capa uma vez, um arquivo por linha que passa no filtro, sem nome repetido', () => {
    const plan = planBatch(copy(), table);
    expect(plan.items).toEqual([
      { pageId: 'page-capa', row: null, fileName: 'Capa.png' },
      { pageId: 'page-produto', row: 0, fileName: 'Coca-R$ 9,90.png' },
      { pageId: 'page-produto', row: 2, fileName: 'COCA-R$ 9,90 (2).png' },
      { pageId: 'page-produto', row: 3, fileName: 'Café-consulte.png' },
    ]);
  });

  it('AM2: nenhuma linha, ou nenhuma página de dados: nada a gerar, nem a capa', () => {
    expect(planBatch(copy(), { ...table, rows: [], lines: [] }).items).toEqual([]);
    const fixed = copy();
    fixed.pages.pop();
    expect(planBatch(fixed, table).items).toEqual([]);
  });

  it('AM3: duas páginas de dados dão dois arquivos por linha, linha por linha', () => {
    const template = copy();
    template.pages[0].isDataPage = true;
    expect(
      planBatch(template, table)
        .items.map((item) => item.fileName)
        .slice(0, 3),
    ).toEqual([
      'Coca-R$ 9,90 - Capa.png',
      'Coca-R$ 9,90 - Produto.png',
      'COCA-R$ 9,90 - Capa (2).png',
    ]);
  });
});

describe('runBatch', () => {
  it('AM4: cada arquivo recebe só a página dele, preenchida com a linha dele, na ordem', async () => {
    const { written, rendered, progress } = await run(copy());
    expect(written).toEqual(planBatch(copy(), table).items.map((item) => item.fileName));
    expect(progress).toEqual([1, 2, 3, 4]);
    expect(rendered.map((template) => template.pages.map((page) => page.id))).toEqual([
      ['page-capa'],
      ['page-produto'],
      ['page-produto'],
      ['page-produto'],
    ]);
    expect(rendered[3].pages[0].frames[0]).toMatchObject({ role: 'static', content: 'Café' });
  });

  it('AM5: avisos iguais se juntam, com a linha do Excel; preço que não se lê também avisa', async () => {
    const fallback = [{ frameId: 'frame-foto-produto', kind: 'fallback' as const }];
    const { warnings } = await run(copy(), table, {
      render: async (page) => ({
        bytes: new Uint8Array(1),
        problems: page.pages[0].id === 'page-produto' ? fallback : [],
      }),
    });
    expect(warnings).toEqual([
      {
        kind: 'fallback',
        subject: 'frame-foto-produto',
        files: [
          { fileName: 'Coca-R$ 9,90.png', line: 2 },
          { fileName: 'COCA-R$ 9,90 (2).png', line: 5 },
          { fileName: 'Café-consulte.png', line: 6 },
        ],
      },
      { kind: 'unreadable', subject: 'Preço', files: [{ fileName: 'Café-consulte.png', line: 6 }] },
    ]);
  });

  it('AM6: coluna que o CSV não tem: o {preco} não sai no arquivo, e avisa; célula vazia não avisa', async () => {
    const data: CsvTable = {
      headers: ['nome', 'arquivo_imagem'],
      rows: [['Coca', '']],
      lines: [2],
      overflowing: [],
    };
    const { warnings, rendered } = await run(copy(), data);
    const [nome, preco] = rendered[1].pages[0].frames;
    expect(nome.visible).toBe(true);
    expect(preco.visible).toBe(false);
    expect(warnings).toEqual([
      {
        kind: 'unlinked',
        subject: 'frame-preco-produto',
        files: [{ fileName: 'Coca.png', line: 2 }],
      },
    ]);
  });

  it('AM7: frame de dados numa página fixa também não sai com o nome da coluna', async () => {
    const template = copy();
    template.pages[0].frames.push({ ...template.pages[1].frames[0], id: 'nome-na-capa' });
    const { warnings, rendered } = await run(template);
    expect(rendered[0].pages[0].frames.at(-1)?.visible).toBe(false);
    expect(warnings[0]).toEqual({
      kind: 'unlinked',
      subject: 'nome-na-capa',
      files: [{ fileName: 'Capa.png', line: null }],
    });
  });

  it('AM8: cancelar para antes do arquivo seguinte; falha ao guardar para e sobe', async () => {
    let done = 0;
    const cancelled = await run(copy(), table, {
      onProgress: (count) => (done = count),
      cancelled: () => done === 2,
    });
    expect(cancelled.written).toHaveLength(2);
    await expect(
      run(copy(), table, {
        output: {
          label: 'x',
          keepsPartial: true,
          write: () => Promise.reject(new Error('disco cheio')),
          close: async () => undefined,
        },
      }),
    ).rejects.toThrow('disco cheio');
  });
});
