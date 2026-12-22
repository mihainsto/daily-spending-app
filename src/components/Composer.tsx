import { Check, NotebookPen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { setPrefs } from '../db';
import { usePrefs } from '../hooks/data';
import { useMoney } from '../hooks/useMoney';
import type { CategoryId } from '../lib/categories';
import { monthOf } from '../lib/dates';
import { convert } from '../lib/fx';
import { haptic } from '../lib/haptics';
import {
  applyKey,
  CURRENCIES,
  CURRENCY_META,
  formatMoney,
  formatTyped,
  minorToInput,
  parseAmount,
  type Currency,
} from '../lib/money';
import { CategoryPicker } from './CategoryPicker';
import { Keypad } from './Keypad';
import { SegmentedControl } from './SegmentedControl';

export interface ComposerValue {
  amountMinor: number;
  currency: Currency;
  category: CategoryId;
  note?: string;
}

interface Props {
  /** Date the expense belongs to (for the conversion hint). */
  date: string;
  initial?: ComposerValue;
  submitLabel?: string;
  onSubmit: (v: ComposerValue) => Promise<void> | void;
  /** Reset the amount after a successful submit (add mode). */
  resetOnSubmit?: boolean;
}

/** Amount readout + currency + category + keypad + submit. Used for adding and editing. */
export function Composer({ date, initial, submitLabel = 'Add Expense', onSubmit, resetOnSubmit = true }: Props) {
  const prefs = usePrefs();
  const money = useMoney();
  const editing = !!initial;
  const [value, setValue] = useState(initial ? minorToInput(initial.amountMinor) : '');
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? prefs.inputCurrency);
  const [category, setCategory] = useState<CategoryId>(initial?.category ?? prefs.lastCategory);
  const [note, setNote] = useState(initial?.note ?? '');
  const [noteOpen, setNoteOpen] = useState(!!initial?.note);
  const [done, setDone] = useState(false);
  const [bump, setBump] = useState(0);
  const noteRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Follow saved preferences once they load (add mode only).
  useEffect(() => {
    if (!editing) setCurrency(prefs.inputCurrency);
  }, [prefs.inputCurrency, editing]);
  useEffect(() => {
    if (!editing) setCategory(prefs.lastCategory);
  }, [prefs.lastCategory, editing]);

  // Physical keyboard support (desktop / iPad).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // Only the composer in the top-most layer (page or open sheet) takes key presses.
      const sheets = document.querySelectorAll('.sheet-root');
      const top = sheets[sheets.length - 1];
      if (top ? !top.contains(rootRef.current) : false) return;
      if (/^\d$/.test(e.key) || e.key === '.' || e.key === ',') setValue((v) => applyKey(v, e.key === ',' ? '.' : e.key));
      else if (e.key === 'Backspace') setValue((v) => applyKey(v, 'del'));
      else if (e.key === 'Enter') submitRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const amountMinor = parseAmount(value);
  const canSubmit = amountMinor > 0;
  const rates = money.rates(monthOf(date));
  // Hint in the display currency, or else the first other currency with a rate.
  const other: Currency | undefined =
    money.display !== currency ? money.display : CURRENCIES.find((c) => c !== currency && rates[c]);
  const converted = amountMinor > 0 && other ? convert(amountMinor, currency, other, rates) : null;
  const meta = CURRENCY_META[currency];

  const submit = async () => {
    if (!canSubmit) return;
    await onSubmit({ amountMinor, currency, category, note: note.trim() || undefined });
    haptic();
    if (resetOnSubmit) {
      setValue('');
      setNote('');
      setNoteOpen(false);
    }
    setDone(true);
    window.setTimeout(() => setDone(false), 1100);
  };
  const submitRef = useRef(submit);
  submitRef.current = submit;

  const typed = formatTyped(value);
  const len = typed.length;
  const sizeClass = len > 9 ? 'is-xs' : len > 6 ? 'is-sm' : '';

  return (
    <div className="composer" ref={rootRef}>
      <SegmentedControl
        className="composer-currency"
        ariaLabel="Entry currency"
        value={currency}
        options={CURRENCIES.map((c) => ({ value: c, label: c }))}
        onChange={(c) => {
          setCurrency(c);
          if (!editing) void setPrefs({ inputCurrency: c });
        }}
      />

      <div className={`amount ${sizeClass}${value ? '' : ' is-empty'}`} aria-live="polite">
        <span key={bump} className="amount-value tnum">
          {meta.after ? null : <span className="amount-symbol">{meta.symbol}</span>}
          {typed}
          {meta.after ? <span className="amount-symbol amount-symbol-after">{meta.symbol}</span> : null}
        </span>
      </div>
      <div className="amount-hint tnum">
        {converted !== null && other ? `≈ ${formatMoney(converted, other, { decimals: 2 })}` : ' '}
      </div>

      {noteOpen ? (
        <input
          ref={noteRef}
          autoFocus={!editing}
          className="note-input"
          placeholder="Note"
          value={note}
          maxLength={60}
          enterKeyHint="done"
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      ) : (
        <button
          type="button"
          className="note-link"
          onClick={() => setNoteOpen(true)}
        >
          <NotebookPen size={14} strokeWidth={2.2} /> Add Note
        </button>
      )}

      <CategoryPicker
        value={category}
        onChange={(id) => {
          setCategory(id);
          if (!editing) void setPrefs({ lastCategory: id });
        }}
      />

      <Keypad
        onKey={(k) => {
          setValue((v) => applyKey(v, k));
          setBump((b) => b + 1);
        }}
      />

      <button
        type="button"
        className={`primary-button${done ? ' is-done' : ''}`}
        disabled={!canSubmit && !done}
        onClick={submit}
      >
        {done ? (
          <>
            <Check size={20} strokeWidth={3} /> {editing ? 'Saved' : 'Added'}
          </>
        ) : (
          submitLabel
        )}
      </button>
    </div>
  );
}
