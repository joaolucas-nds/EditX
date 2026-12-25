/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { withDpi } from './PngDensity';

const png = new Uint8Array(readFileSync('public/exemplo/imagens/_placeholder.png'));

/** Os blocos do PNG: tipo, dados e se o CRC confere (pelo CRC do Node, não pelo do módulo). */
function chunks(bytes: Uint8Array) {
  const buffer = Buffer.from(bytes);
  const list: { type: string; data: Buffer; valid: boolean }[] = [];
  for (let offset = 8; offset < buffer.length;) {
    const length = buffer.readUInt32BE(offset);
    const body = buffer.subarray(offset + 4, offset + 8 + length);
    list.push({
      type: body.toString('latin1', 0, 4),
      data: body.subarray(4),
      valid: crc32(body) === buffer.readUInt32BE(offset + 8 + length),
    });
    offset += 12 + length;
  }
  return list;
}

describe('withDpi', () => {
  it('AH1: grava a resolução logo depois do cabeçalho, com o CRC certo e sem tocar no resto', () => {
    const result = chunks(withDpi(png, 300));
    expect(result[0].type).toBe('IHDR');
    expect(result[1].type).toBe('pHYs');
    expect(result[1].data.readUInt32BE(0)).toBe(11811); // 300 dpi em pixels por metro
    expect(result[1].data.readUInt32BE(4)).toBe(11811);
    expect(result[1].data[8]).toBe(1);
    expect(result.every((chunk) => chunk.valid)).toBe(true);
    const others = (list: ReturnType<typeof chunks>) => list.filter((c) => c.type !== 'pHYs');
    expect(others(result)).toEqual(others(chunks(png)));
  });

  it('AH2: resolução que já existe é trocada, não repetida', () => {
    const twice = chunks(withDpi(withDpi(png, 72), 150)).filter((chunk) => chunk.type === 'pHYs');
    expect(twice).toHaveLength(1);
    expect(twice[0].data.readUInt32BE(0)).toBe(5906);
  });

  it('AH3: o que não é PNG lança', () => {
    expect(() => withDpi(new Uint8Array(40), 300)).toThrow('não é um PNG');
    expect(() => withDpi(new Uint8Array(0), 300)).toThrow('não é um PNG');
  });
});
