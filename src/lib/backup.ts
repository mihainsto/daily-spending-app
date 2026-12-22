import { db, type Expense, type Prefs } from '../db';
import type { MonthSetting } from './fx';
import { CATEGORIES } from './categories';
import { CURRENCIES, type Currency } from './money';

export const BACKUP_VERSION = 1;

export interface Backup {
  app: 'daily-spending';
  version: number;
  exportedAt: string;
  expenses: Expense[];
  monthSettings: MonthSetting[];
  prefs?: Prefs;
}

export async function buildBackup(): Promise<Backup> {
  const [expenses, monthSettings, prefs] = await Promise.all([
    db.expenses.toArray(),
    db.monthSettings.toArray(),
    db.prefs.get('prefs'),
  ]);
  return {
    app: 'daily-spending',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    expenses,
    monthSettings,
    prefs,
  };
}

const CAT_IDS = new Set(CATEGORIES.map((c) => c.id));
const isDate = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isCurrency = (s: unknown) => CURRENCIES.includes(s as Currency);

/** Validates a parsed backup file. Throws with a readable message when invalid. */
export function validateBackup(data: unknown): Backup {
  const b = data as Partial<Backup>;
  if (!b || b.app !== 'daily-spending' || !Array.isArray(b.expenses) || !Array.isArray(b.monthSettings)) {
    throw new Error('This file is not a Spending backup.');
  }
  if ((b.version ?? 0) > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of the app.');
  }
  for (const e of b.expenses) {
    if (
      !isDate(e.date) ||
      !Number.isInteger(e.amountMinor) ||
      e.amountMinor <= 0 ||
      !isCurrency(e.currency) ||
      !CAT_IDS.has(e.category)
    ) {
      throw new Error('The backup contains an invalid expense.');
    }
  }
  for (const s of b.monthSettings) {
    if (typeof s.month !== 'string' || !/^\d{4}-\d{2}$/.test(s.month)) {
      throw new Error('The backup contains an invalid month setting.');
    }
    if (s.categoryBudgets !== undefined) {
      const entries = Object.entries(s.categoryBudgets ?? {});
      if (typeof s.categoryBudgets !== 'object' || entries.some(([k, v]) => !CAT_IDS.has(k as never) || typeof v !== 'number' || v < 0)) {
        throw new Error('The backup contains invalid category budgets.');
      }
    }
  }
  return b as Backup;
}

/** Replaces all data with the backup's contents. */
export async function restoreBackup(b: Backup): Promise<void> {
  await db.transaction('rw', db.expenses, db.monthSettings, db.prefs, async () => {
    await db.expenses.clear();
    await db.monthSettings.clear();
    await db.expenses.bulkAdd(
      b.expenses.map((e) => ({
        date: e.date,
        amountMinor: e.amountMinor,
        currency: e.currency,
        category: e.category,
        note: e.note,
        createdAt: e.createdAt ?? Date.now(),
      })),
    );
    await db.monthSettings.bulkPut(b.monthSettings);
    if (b.prefs) await db.prefs.put({ ...b.prefs, key: 'prefs' });
  });
}

export async function eraseAll(): Promise<void> {
  await db.transaction('rw', db.expenses, db.monthSettings, db.prefs, async () => {
    await db.expenses.clear();
    await db.monthSettings.clear();
    await db.prefs.clear();
  });
}
