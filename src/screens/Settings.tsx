import { ArrowLeftRight, CalendarPlus, Download, Keyboard, Upload, Wallet } from 'lucide-react';
import { useRef, useState } from 'react';
import { Group, Row } from '../components/Group';
import { MonthSettingSheet } from '../components/MonthSettingSheet';
import { Page } from '../components/Page';
import { SegmentedControl } from '../components/SegmentedControl';
import { setPrefs } from '../db';
import { usePrefs, useSettings } from '../hooks/data';
import { buildBackup, eraseAll, restoreBackup, validateBackup } from '../lib/backup';
import { currentMonth, monthLabel, todayISO } from '../lib/dates';
import { budgetForMonth, cleanCategoryBudgets, RATE_FIELD, rateForMonth, type MonthSetting, type SettingsMap } from '../lib/fx';
import { CURRENCIES, FOREIGN_CURRENCIES, formatMoney } from '../lib/money';

const Glyph = ({ bg, children }: { bg: string; children: React.ReactNode }) => (
  <span className="cat-icon" style={{ width: 30, height: 30, borderRadius: 8, background: bg, color: '#fff' }}>
    {children}
  </span>
);

const fmtRate = (r: number) => r.toLocaleString(undefined, { maximumFractionDigits: 4 });

/** "RON 7.7 · USD 32.5" for a month, marking rates borrowed from another month. */
const ratesSummary = (month: string, map: SettingsMap) =>
  FOREIGN_CURRENCIES.map((c) => {
    const r = rateForMonth(month, map, c);
    if (!r) return null;
    return `${c} ${fmtRate(r.rate)}${r.exact ? '' : ` (${monthLabel(r.sourceMonth, { short: true })})`}`;
  })
    .filter(Boolean)
    .join(' · ');

const ownRates = (s: MonthSetting) =>
  FOREIGN_CURRENCIES.filter((c) => s[RATE_FIELD[c]])
    .map((c) => `1 ${c} = ${fmtRate(s[RATE_FIELD[c]]!)} ฿`)
    .join(' · ');

const budgetSummary = (s: MonthSetting) => {
  const cur = s.budgetCurrency ?? 'THB';
  const n = Object.keys(cleanCategoryBudgets(s.categoryBudgets)).length;
  const cats = n ? `${n} ${n === 1 ? 'category' : 'categories'}` : '';
  if (s.budgetMinor) return `Budget ${formatMoney(s.budgetMinor, cur)}${cats ? ` · ${cats}` : ''}`;
  return cats ? `Budgets for ${cats}` : null;
};

export function Settings() {
  const prefs = usePrefs();
  const { list, map } = useSettings();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const thisMonth = currentMonth();
  const rates = ratesSummary(thisMonth, map);
  const plan = budgetForMonth(thisMonth, map);
  const catCount = plan ? Object.keys(plan.categories).length : 0;

  const exportData = async () => {
    const backup = await buildBackup();
    const name = `spending-backup-${todayISO()}.json`;
    const file = new File([JSON.stringify(backup, null, 2)], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Spending backup' });
        return;
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importData = async (file: File) => {
    try {
      const backup = validateBackup(JSON.parse(await file.text()));
      const when = new Date(backup.exportedAt).toLocaleDateString();
      if (
        window.confirm(
          `Replace all current data with this backup from ${when}? It has ${backup.expenses.length} expenses. This can't be undone.`,
        )
      ) {
        await restoreBackup(backup);
        window.alert('Backup restored.');
      }
    } catch (err) {
      window.alert(err instanceof SyntaxError ? 'This file is not valid JSON.' : (err as Error).message);
    }
  };

  return (
    <Page title="Settings">
      <Group header={monthLabel(thisMonth)}>
        <Row
          icon={
            <Glyph bg="var(--green)">
              <ArrowLeftRight size={17} strokeWidth={2.4} />
            </Glyph>
          }
          label="Exchange Rates"
          value={rates || 'Not Set'}
          chevron
          onClick={() => setEditing(thisMonth)}
        />
        <Row
          icon={
            <Glyph bg="var(--indigo)">
              <Wallet size={17} strokeWidth={2.4} />
            </Glyph>
          }
          label="Budget"
          detail={
            plan
              ? [
                  catCount ? `${catCount} ${catCount === 1 ? 'category' : 'categories'}` : 'No category budgets',
                  plan.exact ? null : `from ${monthLabel(plan.sourceMonth, { short: true })}`,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : undefined
          }
          value={plan ? formatMoney(plan.total, plan.currency) : 'None'}
          chevron
          onClick={() => setEditing(thisMonth)}
        />
      </Group>

      <Group
        header="All Months"
        footer="Each month can have its own exchange rate and budgets. Months without their own use the most recent earlier ones."
      >
        {list
          .filter((s) => s.month !== thisMonth)
          .map((s) => (
            <Row
              key={s.month}
              label={monthLabel(s.month)}
              detail={
                [
                  ownRates(s) || 'No rates',
                  budgetSummary(s),
                ]
                  .filter(Boolean)
                  .join(' · ')
              }
              chevron
              onClick={() => setEditing(s.month)}
            />
          ))}
        <Row
          icon={<CalendarPlus size={20} strokeWidth={2} />}
          label="Add Month…"
          accent
          onClick={() => setEditing('new')}
        />
      </Group>

      <Group header="Preferences" footer="The display currency can also be flipped anytime with the switch at the top of each screen.">
        <Row
          icon={
            <Glyph bg="var(--blue)">
              <Keyboard size={17} strokeWidth={2.4} />
            </Glyph>
          }
          label="Entry Currency"
        >
          <SegmentedControl
            value={prefs.inputCurrency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            onChange={(c) => void setPrefs({ inputCurrency: c })}
            ariaLabel="Entry currency"
          />
        </Row>
        <Row
          icon={
            <Glyph bg="var(--orange)">
              <ArrowLeftRight size={17} strokeWidth={2.4} />
            </Glyph>
          }
          label="Show In"
        >
          <SegmentedControl
            value={prefs.displayCurrency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            onChange={(c) => void setPrefs({ displayCurrency: c })}
            ariaLabel="Display currency"
          />
        </Row>
      </Group>

      <Group
        header="Backup"
        footer="Your data is stored only on this device. Export a backup now and then, and before deleting the app."
      >
        <Row icon={<Upload size={20} strokeWidth={2} />} label="Export Data" accent onClick={exportData} />
        <Row icon={<Download size={20} strokeWidth={2} />} label="Import Data…" accent onClick={() => fileRef.current?.click()} />
      </Group>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void importData(f);
        }}
      />

      <Group>
        <Row
          label="Erase All Data"
          destructive
          onClick={async () => {
            if (window.confirm('Erase all expenses, rates and budgets from this device? This cannot be undone.')) {
              await eraseAll();
            }
          }}
        />
      </Group>

      <p className="about">Spending {__APP_VERSION__}</p>

      <MonthSettingSheet month={editing} onClose={() => setEditing(null)} />
    </Page>
  );
}
