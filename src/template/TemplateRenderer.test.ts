import { describe, expect, it } from 'vitest';
import type { CsvTable } from '../csv/CsvParser';
import { catalogoSimplesExample } from './__examples__/catalogo-simples.example';
import { renderRow } from './TemplateRenderer';
import { validateTemplate } from './TemplateValidator';

const table: CsvTable = {
  headers: ['preco', 'nome', 'arquivo_imagem'],
  rows: [
    ['1.299,90', 'Cafeteira\r\nelétrica', ' cafe.png '],
    ['consulte', '', ''],
  ],
  lines: [2, 3],
  overflowing: [],
};

/** Os frames da página de produto do exemplo, com a linha `index`: nome, preço e foto. */
const product = (index: number, data = table) =>
  renderRow(catalogoSimplesExample, data, index).pages[1].frames;

describe('renderRow', () => {
  it('AF1: texto formatado e imagem com a pasta, como frames fixos; o resto do frame não muda', () => {
    const before = structuredClone(catalogoSimplesExample);
    const [nome, preco, foto] = product(0);
    expect(nome).toMatchObject({ role: 'static', content: 'Cafeteira\nelétrica' });
    expect(preco).toMatchObject({ role: 'static', content: 'R$\u00a01.299,90' });
    expect(foto).toMatchObject({
      role: 'static',
      src: './imagens/cafe.png',
      fallback: './imagens/_placeholder.png',
      transform: before.pages[1].frames[2].transform,
    });
    expect('csvColumn' in nome).toBe(false);
    expect(catalogoSimplesExample).toEqual(before);
  });

  it('AF2: o resultado é um template válido, e a página sem dados fica igual', () => {
    const result = renderRow(catalogoSimplesExample, table, 0);
    expect(validateTemplate(result).ok).toBe(true);
    expect(result.pages[0]).toEqual(catalogoSimplesExample.pages[0]);
  });

  it('AF3: célula vazia deixa o texto vazio e a imagem no fallback', () => {
    const [nome, preco, foto] = product(1);
    expect(nome).toMatchObject({ role: 'static', content: '' });
    expect(preco).toMatchObject({ content: 'consulte' });
    expect(foto).toEqual(catalogoSimplesExample.pages[1].frames[2]);
  });

  it('AF4: coluna que o CSV não tem e linha que não existe ficam como sem CSV', () => {
    const [nome, preco] = product(0, { ...table, headers: ['valor', 'nome', 'arquivo_imagem'] });
    expect(nome).toMatchObject({ role: 'static' });
    expect(preco).toEqual(catalogoSimplesExample.pages[1].frames[1]);
    expect(renderRow(catalogoSimplesExample, table, 9)).toBe(catalogoSimplesExample);
  });
});
