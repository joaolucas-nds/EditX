import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeCsv, parseCsv } from './CsvParser';
import type { CsvTable } from './CsvParser';

/** Os bytes de um texto numa codificação do Node, num buffer próprio. */
const bytes = (text: string, encoding: BufferEncoding = 'utf8'): ArrayBuffer =>
  new Uint8Array(Buffer.from(text, encoding)).buffer;

/** A tabela de um CSV que tem de ser aceito. */
function table(text: string, preferred = ','): CsvTable {
  const result = parseCsv(text, preferred);
  if (!result.ok) throw new Error(`recusado: ${result.problem.kind}`);
  return result.table;
}

const problem = (text: string) => {
  const result = parseCsv(text, ',');
  return result.ok ? null : result.problem;
};

describe('decodeCsv', () => {
  it('AB1: UTF-8 com e sem BOM, Windows-1252 e UTF-16 dão o mesmo texto', () => {
    expect(decodeCsv(bytes('Pão;Açaí'))).toBe('Pão;Açaí');
    expect(decodeCsv(bytes('\ufeffPão;Açaí'))).toBe('Pão;Açaí');
    expect(decodeCsv(bytes('Pão;Açaí', 'latin1'))).toBe('Pão;Açaí');
    expect(decodeCsv(bytes('\ufeffPão;Açaí', 'utf16le'))).toBe('Pão;Açaí');
    expect(decodeCsv(bytes(''))).toBe('');
  });
});

describe('parseCsv', () => {
  it('AB2: acha o separador no cabeçalho, mesmo com vírgulas nos dados e outro no template', () => {
    expect(table('nome;preco\r\nCoca;5,99\r\n')).toEqual({
      headers: ['nome', 'preco'],
      rows: [['Coca', '5,99']],
      lines: [2],
      overflowing: [],
    });
    expect(table('nome;preco\nA, b, c;1,50\nB, d, e;2,50\n').rows[0]).toEqual(['A, b, c', '1,50']);
    expect(table('nome\tpreco\nA\t1,5\n').headers).toEqual(['nome', 'preco']);
    expect(table('nome,preco\nA,1\n', ';').headers).toEqual(['nome', 'preco']);
    expect(table('"a;b;c",preco\nx,1\n').headers).toEqual(['a;b;c', 'preco']);
  });

  it('AB3: uma coluna só; empate vai para o separador do template', () => {
    expect(table('nome\nCoca, 2L\n', ';').rows).toEqual([['Coca, 2L']]);
    expect(table('a;b,c\n1;2,3\n', ',').headers).toEqual(['a;b', 'c']);
    expect(table('a;b,c\n1;2,3\n', ';').headers).toEqual(['a', 'b,c']);
  });

  it('AB4: a linha sep= do Excel manda no separador e não conta', () => {
    expect(table('sep=|\nnome|desc\nA|x;y;z\n')).toEqual({
      headers: ['nome', 'desc'],
      rows: [['A', 'x;y;z']],
      lines: [2],
      overflowing: [],
    });
  });

  it('AB5: aspas guardam separador, quebra de linha e aspas; polegada solta passa', () => {
    expect(table('nome;desc\n"Coca; 2L";"linha 1\nlinha 2"\nTV 32";"diz ""oi"""\n').rows).toEqual([
      ['Coca; 2L', 'linha 1\nlinha 2'],
      ['TV 32"', 'diz "oi"'],
    ]);
  });

  it('AB6: linhas e colunas vazias sobrando saem; linha curta completa com vazio', () => {
    expect(table(' nome ;;preco;;\nA;;1;;\n;;;;\n\nB\n')).toEqual({
      headers: ['nome', 'preco'],
      rows: [
        ['A', '1'],
        ['B', ''],
      ],
      lines: [2, 5],
      overflowing: [],
    });
  });

  it('AB7: valor além da última coluna é avisado com o número de linha do Excel', () => {
    const result = table('nome,preco\nA,1\n\nCoca,5,99\nB,2,\n');
    expect(result.overflowing).toEqual([4]);
    expect(result.rows).toHaveLength(3);
  });

  it('AB8: recusa vazio, coluna com valores sem nome, nome repetido e aspas sem par', () => {
    expect(problem('')).toEqual({ kind: 'empty' });
    expect(problem(';;\n')).toEqual({ kind: 'empty' });
    expect(problem('nome;;preco\nA;x;1\n')).toEqual({ kind: 'unnamed-column', column: 2 });
    expect(problem('nome;preco;nome \nA;1;B\n')).toEqual({
      kind: 'duplicate-column',
      name: 'nome',
    });
    expect(problem('nome;desc\nA;x\n"Coca;x\nB;y\n')).toEqual({ kind: 'quotes', row: 3 });
  });

  it('AB9: o CSV do exemplo abre, com as colunas do template', () => {
    const file = readFileSync('public/exemplo/produtos.csv');
    const { headers, rows } = table(decodeCsv(new Uint8Array(file).buffer));
    expect(headers).toEqual(['nome', 'preco', 'arquivo_imagem', 'ativo']);
    expect(rows).toHaveLength(4);
    expect(rows[1][0]).toBe('Pão de queijo congelado, pacote 1 kg');
  });
});
