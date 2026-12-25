/**
 * PngDensity.ts
 *
 * Grava a resolução num PNG, PURO (DEC-032): o navegador codifica o canvas sem ela, e um programa de impressão abriria um
 * A4 de 300 dpi no tamanho errado. A resolução mora no bloco `pHYs`, que tem de vir antes dos dados da imagem.
 */

const SIGNATURE_LENGTH = 8;
/** Tamanho (4), tipo (4) e CRC (4), em volta dos dados de cada bloco. */
const CHUNK_OVERHEAD = 12;
const METERS_PER_INCH = 0.0254;

/** CRC-32 do PNG (o mesmo do ZIP). */
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** O bloco `pHYs`: pixels por metro nos dois eixos. */
function densityChunk(dpi: number): Uint8Array {
  const chunk = new Uint8Array(CHUNK_OVERHEAD + 9);
  const view = new DataView(chunk.buffer);
  const perMeter = Math.round(dpi / METERS_PER_INCH);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // «pHYs»
  view.setUint32(8, perMeter);
  view.setUint32(12, perMeter);
  chunk[16] = 1; // a unidade é o metro
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  return chunk;
}

/**
 * O mesmo PNG com a resolução `dpi`. Um `pHYs` que já exista é trocado (dois são um arquivo inválido).
 *
 * @throws Error se os bytes não são de um PNG.
 */
export function withDpi(png: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  if (png.length < SIGNATURE_LENGTH + CHUNK_OVERHEAD || view.getUint32(0) !== 0x89504e47) {
    throw new Error('O arquivo não é um PNG.');
  }
  const parts: Uint8Array[] = [png.subarray(0, SIGNATURE_LENGTH)];
  let offset = SIGNATURE_LENGTH;
  while (offset + CHUNK_OVERHEAD <= png.length) {
    const end = offset + CHUNK_OVERHEAD + view.getUint32(offset);
    const type = String.fromCharCode(...png.subarray(offset + 4, offset + 8));
    if (type !== 'pHYs') parts.push(png.subarray(offset, end));
    // O IHDR é sempre o primeiro bloco: logo depois dele é um lugar que a norma aceita.
    if (type === 'IHDR') parts.push(densityChunk(dpi));
    offset = end;
  }
  const result = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let position = 0;
  for (const part of parts) {
    result.set(part, position);
    position += part.length;
  }
  return result;
}
