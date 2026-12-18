import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteExpense, updateExpense, type Expense } from '../db';
import { dayLabel, todayISO } from '../lib/dates';
import { Composer } from './Composer';
import { Sheet } from './Sheet';

export function EditExpenseSheet({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  // Keep the last expense while the sheet animates out.
  const [current, setCurrent] = useState<Expense | null>(expense);
  const [date, setDate] = useState(expense?.date ?? todayISO());
  useEffect(() => {
    if (expense) {
      setCurrent(expense);
      setDate(expense.date);
    }
  }, [expense]);

  return (
    <Sheet
      open={!!expense}
      onClose={onClose}
      title="Edit Expense"
      left={
        <button type="button" className="text-button" onClick={onClose}>
          Cancel
        </button>
      }
    >
      {current ? (
        <div className="edit-sheet">
          <label className="date-row">
            <span>Date</span>
            <span className="date-row-value">
              {dayLabel(date)}
              <input
                type="date"
                value={date}
                max={todayISO()}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                aria-label="Date"
              />
            </span>
          </label>
          <Composer
            key={current.id}
            date={date}
            initial={current}
            submitLabel="Save"
            resetOnSubmit={false}
            onSubmit={async (v) => {
              await updateExpense(current.id!, { ...v, note: v.note ?? '', date });
              window.setTimeout(onClose, 350);
            }}
          />
          <button
            type="button"
            className="destructive-button"
            onClick={async () => {
              if (window.confirm('Delete this expense?')) {
                await deleteExpense(current.id!);
                onClose();
              }
            }}
          >
            <Trash2 size={17} strokeWidth={2.2} /> Delete Expense
          </button>
        </div>
      ) : null}
    </Sheet>
  );
}
