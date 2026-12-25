import { describe, expect, it } from 'vitest';
import { catalogoSimplesExample } from '../template/__examples__/catalogo-simples.example';
import { formatCell, parsePrice, unreadableCells } from './CellFormat';

/** O espaço que não quebra, que o Intl põe depois do símbolo da moeda. */
const NBSP = '\u00a0';

describe('parsePrice', () => {
  it('AE1: vírgula é decimal, ponto de três em três é milhar, R$ e espaços não contam', () => {
    const cases: [string, number][] = [
      ['5,99', 5.99],
      ['5', 5],
      ['24,9', 24.9],
      ['1.234,56', 1234.56],
      ['1.234', 1234],
      ['12.345.678,9', 12345678.9],
      ['5.99', 5.99],
      ['0.500', 0.5],
      ['0,5', 0.5],
      [` R$ 1.299,90 `, 1299.9],
      [`R$${NBSP}7,00`, 7],
      ['-3,50', -3.5],
    ];
    for (const [text, value] of cases) expect(parsePrice(text), text).toBe(value);
  });

  it('AE2: o que não é um preço em pt-BR não vira outro número', () => {
    for (const text of ['consulte', '1,234.56', '5,99 kg', '1.23.456', '5,', '', '-', '2 por 5,00'])
      expect(parsePrice(text), text).toBeNull();
  });
});

describe('formatCell', () => {
  it('AE3: moeda em pt-BR, outra moeda, e código de moeda inválido', () => {
    expect(formatCell('1299,9', 'currency:BRL')).toBe(`R$${NBSP}1.299,90`);
    expect(formatCell('5', 'currency:USD')).toBe(`US$${NBSP}5,00`);
    expect(formatCell('5', 'currency:reais')).toBe('5');
  });

  it('AE4: vazio segue vazio, e o que não se lê sai como está escrito', () => {
    expect(formatCell('', 'currency:BRL')).toBe('');
    expect(formatCell('consulte', 'currency:BRL')).toBe('consulte');
    expect(formatCell('amanhã', 'date:DD/MM/YYYY')).toBe('amanhã');
    expect(formatCell(' 5,99 ', null)).toBe(' 5,99 ');
  });

  it('AE5: data escrita no Brasil ou ISO, em qualquer ordem de saída; a que não existe não anda', () => {
    expect(formatCell('5/1/2027', 'date:DD/MM/YYYY')).toBe('05/01/2027');
    expect(formatCell('2027-01-05 00:00:00', 'date:DD/MM/YY')).toBe('05/01/27');
    expect(formatCell('05/01/27', 'date:YYYY-MM-DD')).toBe('2027-01-05');
    expect(formatCell('31/02/2027', 'date:DD/MM/YYYY')).toBe('31/02/2027');
    expect(formatCell('2027-13-01', 'date:DD/MM/YYYY')).toBe('2027-13-01');
  });

  it('AE6: maiúsculas e minúsculas com acento', () => {
    expect(formatCell('Pão de Açúcar', 'uppercase')).toBe('PÃO DE AÇÚCAR');
    expect(formatCell('PÃO', 'lowercase')).toBe('pão');
  });
});

describe('unreadableCells', () => {
  it('AE7: conta só coluna usada por um frame, com o número da linha no Excel; vazio não conta', () => {
    const template = structuredClone(catalogoSimplesExample);
    template.csvMapping.columns[3].format = 'currency:BRL'; // `ativo`: nenhum frame usa
    const table = {
      headers: ['nome', 'preco', 'ativo'],
      rows: [
        ['A', '5,99', 'sim'],
        ['B', 'consulte', 'sim'],
        ['C', '', 'sim'],
        ['D', '1,234.56', 'sim'],
      ],
      lines: [2, 4, 5, 6],
      overflowing: [],
    };
    expect(unreadableCells(template, table)).toEqual([
      { csvName: 'preco', label: 'Preço', lines: [4, 6] },
    ]);
  });
});
