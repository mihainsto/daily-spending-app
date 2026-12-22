import { describe, expect, it } from 'vitest';
import { applyKey, formatMoney, formatTyped, minorToInput, parseAmount } from './money';

const type = (keys: string[]) => keys.reduce(applyKey, '');

describe('applyKey', () => {
  it('builds numbers', () => expect(type(['1', '2', '5'])).toBe('125'));
  it('replaces a lone leading zero', () => expect(type(['0', '0', '7'])).toBe('7'));
  it('starts decimals with 0.', () => expect(type(['.', '5'])).toBe('0.5'));
  it('allows only one dot', () => expect(type(['1', '.', '.', '2'])).toBe('1.2'));
  it('caps decimals at 2', () => expect(type(['1', '.', '2', '3', '4'])).toBe('1.23'));
  it('caps integer digits at 7', () => expect(type('123456789'.split(''))).toBe('1234567'));
  it('deletes', () => expect(type(['1', '2', 'del'])).toBe('1'));
});

describe('parseAmount', () => {
  it('parses whole', () => expect(parseAmount('125')).toBe(12500));
  it('parses one decimal', () => expect(parseAmount('12.5')).toBe(1250));
  it('parses two decimals', () => expect(parseAmount('12.05')).toBe(1205));
  it('parses trailing dot', () => expect(parseAmount('12.')).toBe(1200));
  it('empty is 0', () => expect(parseAmount('')).toBe(0));
});

describe('minorToInput', () => {
  it('round trips', () => {
    for (const s of ['125', '12.5', '12.05', '0.5']) expect(minorToInput(parseAmount(s))).toBe(s);
  });
});

describe('formatMoney', () => {
  it('formats THB without cents', () => expect(formatMoney(125000, 'THB')).toBe('฿1,250'));
  it('formats RON with cents', () => expect(formatMoney(15842, 'RON')).toBe('158.42 lei'));
  it('compacts', () => expect(formatMoney(123400, 'THB', { compact: true })).toBe('฿1.2k'));
  it('small compact stays whole', () => expect(formatMoney(45050, 'THB', { compact: true })).toBe('฿451'));
  it('negative', () => expect(formatMoney(-5000, 'THB')).toBe('−฿50'));
  it('formats USD with a leading $', () => expect(formatMoney(125050, 'USD')).toBe('$1,250.50'));
  it('negative USD', () => expect(formatMoney(-500, 'USD')).toBe('−$5'));
  it('formats typed', () => expect(formatTyped('12345.')).toBe('12,345.'));
});
