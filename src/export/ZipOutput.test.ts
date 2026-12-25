import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { openZipOutput } from './ZipOutput';

const bytes = (length: number, value: number) => new Uint8Array(length).fill(value);

/** Os nomes e tamanhos dos arquivos de um ZIP. */
async function contents(blob: Blob): Promise<Record<string, number>> {
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const entries = Object.values(zip.files).map(
    async (file) => [file.name, (await file.async('uint8array')).length] as const,
  );
  return Object.fromEntries(await Promise.all(entries));
}

describe('openZipOutput', () => {
  it('AO1: um ZIP só, entregue no fim, com nomes acentuados e o texto', async () => {
    const downloads: [string, Blob][] = [];
    const output = await openZipOutput('Loja hoje', (name, blob) => downloads.push([name, blob]));
    await output.write('Pão.png', bytes(10, 1));
    await output.write('avisos.txt', 'oi');
    expect(downloads).toEqual([]);
    await output.close();
    expect(downloads.map(([name]) => name)).toEqual(['Loja hoje.zip']);
    expect(await contents(downloads[0][1])).toEqual({ 'Pão.png': 10, 'avisos.txt': 2 });
  });

  it('AO2: passou do tamanho, sai em partes, sem perder nem repetir arquivo', async () => {
    const downloads: [string, Blob][] = [];
    const output = await openZipOutput('L', (name, blob) => downloads.push([name, blob]), 100);
    for (const name of ['a', 'b', 'c']) await output.write(name, bytes(60, 1));
    await output.write('d', bytes(40, 1));
    await output.close();
    expect(downloads.map(([name]) => name)).toEqual([
      'L parte 1.zip',
      'L parte 2.zip',
      'L parte 3.zip',
    ]);
    expect(await Promise.all(downloads.map(([, blob]) => contents(blob)))).toEqual([
      { a: 60 },
      { b: 60 },
      { c: 60, d: 40 },
    ]);
  });
});
