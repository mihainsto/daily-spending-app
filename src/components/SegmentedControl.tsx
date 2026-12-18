import type { ReactNode } from 'react';
import { haptic } from '../lib/haptics';

interface Props<T extends string> {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
  ariaLabel?: string;
}

export function SegmentedControl<T extends string>({ value, options, onChange, className, ariaLabel }: Props<T>) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div
      className={`segmented${className ? ' ' + className : ''}`}
      role="radiogroup"
      aria-label={ariaLabel}
      style={{ ['--n' as string]: options.length, ['--i' as string]: index }}
    >
      <div className="segmented-thumb" aria-hidden />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={`segmented-item${o.value === value ? ' is-active' : ''}`}
          onClick={() => {
            if (o.value !== value) {
              haptic();
              onChange(o.value);
            }
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
