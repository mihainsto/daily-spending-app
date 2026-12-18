import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteMonthSetting, saveMonthSetting } from '../db';
import { useSettings } from '../hooks/data';
import { currentMonth, monthLabel } from '../lib/dates';
import { CURRENCIES, type Currency } from '../lib/money';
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

export function MonthSettingSheet({ month, onClose }: Props) {
  const { map } = useSettings();
  const isNew = month === 'new';
  const [target, setTarget] = useState(currentMonth());
  const [rate, setRate] = useState('');
  const [budget, setBudget] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState<Currency>('THB');

  useEffect(() => {
    if (!month) return;
    const m = month === 'new' ? currentMonth() : month;
    const s = map.get(m);
    setTarget(m);
    setRate(s?.ronToThb ? String(s.ronToThb) : '');
    setBudget(s?.budgetMinor ? String(s.budgetMinor / 100) : '');
    setBudgetCurrency(s?.budgetCurrency ?? 'THB');
    // Only reset when the sheet opens for a month.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const rateNum = toNumber(rate);
  const budgetNum = toNumber(budget);
  const exists = !isNew && map.has(target);
  const canSave = !!target && (rateNum !== undefined || budgetNum !== undefined);

  const save = async () => {
    if (!canSave) return;
    await saveMonthSetting({
      month: target,
      ronToThb: rateNum,
      budgetMinor: budgetNum !== undefined ? Math.round(budgetNum * 100) : undefined,
      budgetCurrency: budgetNum !== undefined ? budgetCurrency : undefined,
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
        header="Exchange Rate"
        footer={
          map.has(target) && isNew
            ? 'This month already has settings; saving will replace them.'
            : 'How many Thai baht one Romanian leu is worth this month. Used to convert between THB and RON.'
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
      </Group>

      <Group header="Budget" footer="Optional. Stats will show what's left and whether you're on track.">
        <Row label="Amount">
          <input
            className="field-input tnum"
            inputMode="decimal"
            placeholder="None"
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
