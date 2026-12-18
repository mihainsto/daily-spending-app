import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { addMonths, monthLabel } from '../lib/dates';
import { haptic } from '../lib/haptics';

interface Props {
  month: string;
  max: string;
  onChange: (m: string) => void;
  sub?: ReactNode;
}

export function MonthSwitcher({ month, max, onChange, sub }: Props) {
  const go = (n: number) => {
    haptic();
    onChange(addMonths(month, n));
  };
  return (
    <div className="month-switcher">
      <button type="button" className="icon-button" onClick={() => go(-1)} aria-label="Previous month">
        <ChevronLeft size={24} strokeWidth={2.4} />
      </button>
      <div className="month-switcher-center">
        <div className="month-switcher-title">{monthLabel(month)}</div>
        {sub ? <div className="month-switcher-sub tnum">{sub}</div> : null}
      </div>
      <button type="button" className="icon-button" onClick={() => go(1)} disabled={month >= max} aria-label="Next month">
        <ChevronRight size={24} strokeWidth={2.4} />
      </button>
    </div>
  );
}
