export type Currency = 'THB' | 'RON' | 'USD';
export const CURRENCIES: Currency[] = ['THB', 'RON', 'USD'];
/** Currencies converted through THB with a per-month rate. */
export type ForeignCurrency = Exclude<Currency, 'THB'>;
export const FOREIGN_CURRENCIES: ForeignCurrency[] = ['RON', 'USD'];

export const CURRENCY_META: Record<Currency, { symbol: string; name: string; after?: boolean }> = {
  THB: { symbol: '฿', name: 'Thai Baht' },
  RON: { symbol: 'lei', name: 'Romanian Leu', after: true },
  USD: { symbol: '$', name: 'US Dollar' },
};

const MAX_INT_DIGITS = 7;

/** Keypad reducer: applies one key ('0'-'9', '.', 'del') to the typed string. */
export function applyKey(value: string, key: string): string {
  if (key === 'del') return value.slice(0, -1);
  if (key === '.') {
    if (value.includes('.')) return value;
    return value === '' ? '0.' : value + '.';
  }
  if (!/^\d$/.test(key)) return value;
  const [int, dec] = value.split('.');
  if (dec !== undefined) {
    if (dec.length >= 2) return value;
    return value + key;
  }
  if (int === '0') return key; // replace a lone leading zero
  if (int.length >= MAX_INT_DIGITS) return value;
  return value + key;
}

/** '12.5' -> 1250 minor units. Empty/invalid -> 0. */
export function parseAmount(value: string): number {
  if (!value) return 0;
  const [int, dec = ''] = value.split('.');
  const i = Number(int || '0');
  const d = Number((dec + '00').slice(0, 2));
  if (!Number.isFinite(i) || !Number.isFinite(d)) return 0;
  return i * 100 + d;
}

/** 1250 -> '12.5' (for re-editing an amount on the keypad). */
export function minorToInput(minor: number): string {
  const i = Math.floor(minor / 100);
  const d = minor % 100;
  if (d === 0) return String(i);
  return `${i}.${String(d).padStart(2, '0').replace(/0$/, '')}`;
}

/** Group an integer-part string with commas: '1234567' -> '1,234,567'. */
export function groupDigits(int: string): string {
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Format a typed keypad string for the big readout, keeping a trailing '.'. */
export function formatTyped(value: string): string {
  if (!value) return '0';
  const [int, dec] = value.split('.');
  return groupDigits(int || '0') + (dec !== undefined ? '.' + dec : '');
}

export interface FormatOptions {
  compact?: boolean;
  /** Hide the currency symbol. */
  bare?: boolean;
  /** Force a number of decimals. Default: 2 if there are cents, else 0. */
  decimals?: number;
  signed?: boolean;
}

/** Format minor units (may be fractional after conversion). */
export function formatMoney(minor: number, currency: Currency, opts: FormatOptions = {}): string {
  const rounded = Math.round(minor);
  const negative = rounded < 0;
  const abs = Math.abs(rounded);
  let body: string;
  if (opts.compact && abs >= 100_000) {
    const units = abs / 100;
    if (units >= 1_000_000) body = trim1(units / 1_000_000) + 'M';
    else body = trim1(units / 1000) + 'k';
  } else {
    const decimals = opts.decimals ?? (opts.compact ? 0 : abs % 100 === 0 ? 0 : 2);
    const units = decimals === 0 ? Math.round(abs / 100) : abs / 100;
    const [int, dec] = units.toFixed(decimals).split('.');
    body = groupDigits(int) + (dec ? '.' + dec : '');
  }
  const sign = negative ? '−' : opts.signed ? '+' : '';
  if (opts.bare) return sign + body;
  const { symbol, after } = CURRENCY_META[currency];
  return after ? `${sign}${body} ${symbol}` : `${sign}${symbol}${body}`;
}

function trim1(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '');
}
