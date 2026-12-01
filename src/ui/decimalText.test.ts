import { describe, expect, it } from 'vitest';
import { formatDecimal, parseDecimal } from './decimalText';

describe('parseDecimal', () => {
  it('N1: vírgula e ponto valem como decimal; espaços nas pontas não contam', () => {
    expect(parseDecimal('12,5')).toBe(12.5);
    expect(parseDecimal('12.5')).toBe(12.5);
    expect(parseDecimal(' 7 ')).toBe(7);
    expect(parseDecimal('-3,25')).toBe(-3.25);
    expect(parseDecimal(',5')).toBe(0.5);
    expect(parseDecimal('12,')).toBe(12);
  });

  it('N2: o que não é número é recusado (null), nunca vira um número parecido', () => {
    for (const text of ['', '  ', 'abc', '12a', '1.234,5', '1,2,3', '--1', '-', ',']) {
      expect(parseDecimal(text)).toBeNull();
    }
  });
});

describe('formatDecimal', () => {
  it('N3: até 2 casas, vírgula decimal, sem zeros à direita e sem -0', () => {
    expect(formatDecimal(12.5)).toBe('12,5');
    expect(formatDecimal(10)).toBe('10');
    expect(formatDecimal(0.1 + 0.2)).toBe('0,3');
    expect(formatDecimal(-0)).toBe('0');
    expect(formatDecimal(43.912)).toBe('43,91');
  });
});
