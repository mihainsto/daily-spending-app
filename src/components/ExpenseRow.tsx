import { useRef, useState } from 'react';
import type { Expense } from '../db';
import { useMoney } from '../hooks/useMoney';
import { CATEGORY_BY_ID } from '../lib/categories';
import { haptic } from '../lib/haptics';
import { formatMoney } from '../lib/money';
import { CategoryIcon } from './CategoryIcon';

const OPEN_X = -84;

interface Props {
  expense: Expense;
  detail?: string;
  onEdit: () => void;
  onDelete: () => void;
}

/** List row with iOS swipe-left-to-delete. */
export function ExpenseRow({ expense, detail, onEdit, onDelete }: Props) {
  const money = useMoney();
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [removing, setRemoving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const g = useRef<{ x: number; y: number; base: number; lock?: 'h' | 'v'; moved: boolean } | null>(null);

  const shown = money.toDisplay(expense);
  const foreign = expense.currency !== money.display;
  const cat = CATEGORY_BY_ID[expense.category];

  const remove = () => {
    haptic();
    setRemoving(true);
    window.setTimeout(onDelete, 260);
  };

  return (
    <div className={`swipe-row${removing ? ' is-removing' : ''}`} ref={ref}>
      <button
        type="button"
        className="swipe-delete"
        style={{ width: Math.max(-dx, 0) }}
        onClick={remove}
        tabIndex={dx < 0 ? 0 : -1}
      >
        <span>Delete</span>
      </button>
      <div
        className={`expense-row${dragging ? ' is-dragging' : ''}`}
        style={{ transform: `translateX(${dx}px)` }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' ? onEdit() : e.key === 'Delete' || e.key === 'Backspace' ? remove() : null)}
        onPointerDown={(e) => {
          g.current = { x: e.clientX, y: e.clientY, base: dx, moved: false };
        }}
        onPointerMove={(e) => {
          const s = g.current;
          if (!s) return;
          const mx = e.clientX - s.x;
          const my = e.clientY - s.y;
          if (!s.lock) {
            if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) {
              s.lock = 'h';
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
            } else if (Math.abs(my) > 8) s.lock = 'v';
          }
          if (Math.abs(mx) > 4 || Math.abs(my) > 4) s.moved = true;
          if (s.lock === 'h') {
            const w = ref.current?.offsetWidth ?? 360;
            const next = Math.min(0, s.base + mx);
            setDx(next < OPEN_X ? Math.max(-w, next) : next);
          }
        }}
        onPointerUp={() => {
          const s = g.current;
          g.current = null;
          setDragging(false);
          if (!s) return;
          if (s.lock === 'h') {
            const w = ref.current?.offsetWidth ?? 360;
            if (dx < -w * 0.55) {
              setDx(-w);
              remove();
            } else setDx(dx < OPEN_X / 2 ? OPEN_X : 0);
          } else if (!s.moved) {
            if (dx !== 0) setDx(0);
            else onEdit();
          }
        }}
        onPointerCancel={() => {
          g.current = null;
          setDragging(false);
          setDx((d) => (d < OPEN_X / 2 ? OPEN_X : 0));
        }}
      >
        <CategoryIcon id={expense.category} />
        <div className="expense-main">
          <div className="expense-text">
            <span className="expense-title">{expense.note || cat.label}</span>
            {detail || expense.note ? (
              <span className="expense-detail">{[expense.note ? cat.label : null, detail].filter(Boolean).join(' · ')}</span>
            ) : null}
          </div>
          <div className="expense-amounts tnum">
            <span className="expense-amount">{shown === null ? formatMoney(expense.amountMinor, expense.currency) : money.fmt(shown)}</span>
            {foreign && shown !== null ? (
              <span className="expense-original">{formatMoney(expense.amountMinor, expense.currency)}</span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
