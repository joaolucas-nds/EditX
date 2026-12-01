import { describe, expect, it } from 'vitest';
import { parseHexColor } from './colorText';

describe('parseHexColor', () => {
  it('V1: aceita com e sem #, 3 ou 6 dígitos, e devolve #RRGGBB em maiúsculas', () => {
    expect(parseHexColor('#1d3557')).toBe('#1D3557');
    expect(parseHexColor('1D3557')).toBe('#1D3557');
    expect(parseHexColor(' #abc ')).toBe('#AABBCC');
    expect(parseHexColor('fff')).toBe('#FFFFFF');
  });

  it('V2: o que não é cor é recusado (null)', () => {
    for (const text of ['', '#', '#12345', '#1234567', 'red', '#ggg', 'rgb(0,0,0)']) {
      expect(parseHexColor(text)).toBeNull();
    }
  });
});
