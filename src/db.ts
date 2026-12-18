import Dexie, { type EntityTable } from 'dexie';
import type { CategoryId } from './lib/categories';
import type { MonthSetting } from './lib/fx';
import type { Currency } from './lib/money';

export interface Expense {
  id?: number;
  date: string; // 'YYYY-MM-DD' local
  amountMinor: number;
  currency: Currency;
  category: CategoryId;
  note?: string;
  createdAt: number;
}

export interface Prefs {
  key: 'prefs';
  inputCurrency: Currency;
  displayCurrency: Currency;
  lastCategory: CategoryId;
}

export const DEFAULT_PREFS: Prefs = {
  key: 'prefs',
  inputCurrency: 'THB',
  displayCurrency: 'THB',
  lastCategory: 'food',
};

export const db = new Dexie('daily-spending') as Dexie & {
  expenses: EntityTable<Expense, 'id'>;
  monthSettings: EntityTable<MonthSetting, 'month'>;
  prefs: EntityTable<Prefs, 'key'>;
};

db.version(1).stores({
  expenses: '++id, date, category, createdAt',
  monthSettings: '&month',
  prefs: '&key',
});

export async function getPrefs(): Promise<Prefs> {
  return { ...DEFAULT_PREFS, ...((await db.prefs.get('prefs')) ?? {}) };
}

export async function setPrefs(patch: Partial<Omit<Prefs, 'key'>>): Promise<void> {
  const current = await getPrefs();
  await db.prefs.put({ ...current, ...patch, key: 'prefs' });
}

export async function addExpense(e: Omit<Expense, 'id' | 'createdAt'>): Promise<number> {
  return (await db.expenses.add({ ...e, createdAt: Date.now() })) as number;
}

export async function updateExpense(id: number, patch: Partial<Expense>): Promise<void> {
  await db.expenses.update(id, patch);
}

export async function deleteExpense(id: number): Promise<void> {
  await db.expenses.delete(id);
}

export async function saveMonthSetting(s: MonthSetting): Promise<void> {
  await db.monthSettings.put(s);
}

export async function deleteMonthSetting(month: string): Promise<void> {
  await db.monthSettings.delete(month);
}
