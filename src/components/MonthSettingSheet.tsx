import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteMonthSetting, saveMonthSetting } from '../db';
import { useSettings } from '../hooks/data';
import { CATEGORIES, type CategoryId } from '../lib/categories';
import { currentMonth, monthLabel, monthName } from '../lib/dates';
import { budgetForMonth, type CategoryBudgets } from '../lib/fx';
import { CURRENCIES, CURRENCY_META, formatMoney, type Currency } from '../lib/money';
import { CategoryIcon } from './CategoryIcon';
import { Group, Row } from './Group';
import { SegmentedControl } from './SegmentedControl';
import { Sheet } from './Sheet';

interface Props {
  /** Month to edit; 'new' to pick a month; null when closed. */
  month: string | 'new' | null;
  onClose: () => void;
}

const toNumber = (s: string) => {
  const n = Number(s.replace(',', '.').trim());
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

type CatInputs = Record<CategoryId, string>;
const EMPTY_CATS: CatInputs = { food: '', groceries: '', transport: '', other: '' };
const minorToField = (m?: number) => (m ? String(m / 100) : '');

export function MonthSettingSheet({ month, onClose }: Props) {
  const { map } = useSettings();
  const isNew = month === 'new';
  const [target, setTarget] = useState(currentMonth());
  const [rate, setRate] = useState('');
  const [usdRate, setUsdRate] = useState('');
  const [budget, setBudget] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState<Currency>('THB');
  const [cats, setCats] = useState<CatInputs>(EMPTY_CATS);

  useEffect(() => {
    if (!month) return;
    const m = month === 'new' ? currentMonth() : month;
    const s = map.get(m);
    setTarget(m);
    setRate(s?.ronToThb ? String(s.ronToThb) : '');
    setUsdRate(s?.usdToThb ? String(s.usdToThb) : '');
    setBudget(s?.budgetMinor ? String(s.budgetMinor / 100) : '');
    setBudgetCurrency(s?.budgetCurrency ?? 'THB');
    setCats({
      food: minorToField(s?.categoryBudgets?.food),
      groceries: minorToField(s?.categoryBudgets?.groceries),
      transport: minorToField(s?.categoryBudgets?.transport),
      other: minorToField(s?.categoryBudgets?.other),
    });
    // Only reset when the sheet opens for a month.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const rateNum = toNumber(rate);
  const usdNum = toNumber(usdRate);
  const budgetNum = toNumber(budget);
  const catBudgets: CategoryBudgets = {};
  for (const c of CATEGORIES) {
    const n = toNumber(cats[c.id]);
    if (n !== undefined) catBudgets[c.id] = Math.round(n * 100);
  }
  const catSum = Object.values(catBudgets).reduce((a, v) => a + (v ?? 0), 0);
  const hasCats = catSum > 0;
  const hasAnyBudget = budgetNum !== undefined || hasCats;
  const exists = !isNew && map.has(target);
  const canSave = !!target && (rateNum !== undefined || usdNum !== undefined || hasAnyBudget);

  // What applies when this month has no budget of its own.
  const inherited = (() => {
    const others = new Map(map);
    others.delete(target);
    const plan = budgetForMonth(target, others);
    return plan && plan.sourceMonth < target ? plan : null;
  })();
  const fmtBudget = (minor: number) => formatMoney(minor, budgetCurrency);
  const overTotal = budgetNum !== undefined && hasCats && catSum > Math.round(budgetNum * 100);

  const save = async () => {
    if (!canSave) return;
    await saveMonthSetting({
      month: target,
      ronToThb: rateNum,
      usdToThb: usdNum,
      budgetMinor: budgetNum !== undefined ? Math.round(budgetNum * 100) : undefined,
      budgetCurrency: hasAnyBudget ? budgetCurrency : undefined,
      categoryBudgets: hasCats ? catBudgets : undefined,
    });
    onClose();
  };

  return (
    <Sheet
      open={!!month}
      onClose={onClose}
      title={isNew ? 'Add Month' : monthLabel(target)}
      left={
        <button type="button" className="text-button" onClick={onClose}>
          Cancel
        </button>
      }
      right={
        <button type="button" className="text-button is-bold" disabled={!canSave} onClick={save}>
          Save
        </button>
      }
    >
      {isNew ? (
        <Group>
          <Row label="Month">
            <input
              className="field-input"
              type="month"
              value={target}
              onChange={(e) => e.target.value && setTarget(e.target.value)}
              aria-label="Month"
            />
          </Row>
        </Group>
      ) : null}

      <Group
        header="Exchange Rates"
        footer={
          map.has(target) && isNew
            ? 'This month already has settings; saving will replace them.'
            : 'How many Thai baht one leu or one dollar is worth this month. Leave USD empty if you don’t use it.'
        }
      >
        <Row label="1 RON =">
          <input
            className="field-input tnum"
            inputMode="decimal"
            placeholder="0.00"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            aria-label="Thai baht per Romanian leu"
            autoFocus={isNew}
          />
          <span className="field-suffix">THB</span>
        </Row>
        <Row label="1 USD =">
          <input
            className="field-input tnum"
            inputMode="decimal"
            placeholder="0.00"
            value={usdRate}
            onChange={(e) => setUsdRate(e.target.value)}
            aria-label="Thai baht per US dollar"
          />
          <span className="field-suffix">THB</span>
        </Row>
      </Group>

      <Group
        header="Budget"
        footer={
          hasCats && budgetNum === undefined
            ? `Optional. Leave empty to use the category total, ${fmtBudget(catSum)}.`
            : inherited && !hasAnyBudget
              ? `Optional. Without a budget here, ${monthName(target)} uses ${monthName(inherited.sourceMonth)}'s budget.`
              : "Optional. Stats will show what's left and whether you're on track. Later months reuse it until you set a new one."
        }
      >
        <Row label="Monthly">
          <input
            className="field-input tnum"
            inputMode="decimal"
            placeholder={hasCats ? (catSum / 100).toLocaleString() : 'None'}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            aria-label="Monthly budget"
          />
        </Row>
        <Row label="Currency">
          <SegmentedControl
            value={budgetCurrency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            onChange={setBudgetCurrency}
            ariaLabel="Budget currency"
          />
        </Row>
      </Group>

      <Group
        header="Category Budgets"
        footer={
          overTotal
            ? `Category budgets add up to ${fmtBudget(catSum)}, more than the monthly budget.`
            : hasCats
              ? `Categories total ${fmtBudget(catSum)}. Stats track each one's pace separately.`
              : 'Optional. Give any category its own limit and Stats will track its pace.'
        }
      >
        {CATEGORIES.map((c) => (
          <Row key={c.id} icon={<CategoryIcon id={c.id} size={28} />} label={c.label}>
            <input
              className="field-input tnum"
              inputMode="decimal"
              placeholder="None"
              value={cats[c.id]}
              onChange={(e) => setCats((prev) => ({ ...prev, [c.id]: e.target.value }))}
              aria-label={`${c.label} budget`}
            />
            <span className="field-suffix">{CURRENCY_META[budgetCurrency].symbol}</span>
          </Row>
        ))}
      </Group>

      {exists ? (
        <div className="group">
          <button
            type="button"
            className="destructive-button full"
            onClick={async () => {
              if (window.confirm(`Remove the settings for ${monthLabel(target)}?`)) {
                await deleteMonthSetting(target);
                onClose();
              }
            }}
          >
            <Trash2 size={17} strokeWidth={2.2} /> Remove Month Settings
          </button>
        </div>
      ) : null}
    </Sheet>
  );
}
