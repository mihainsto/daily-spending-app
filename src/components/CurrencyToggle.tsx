import { ArrowLeftRight } from 'lucide-react';
import { setPrefs } from '../db';
import { usePrefs } from '../hooks/data';
import { useMoney } from '../hooks/useMoney';
import { haptic } from '../lib/haptics';

/**
 * Quick switch for the app-wide display currency. Cycles through THB and the
 * currencies that have an exchange rate, so with only a RON rate set it's a
 * plain THB ⇄ RON flip.
 */
export function CurrencyToggle() {
  const { displayCurrency } = usePrefs();
  const { usable } = useMoney();
  const list = usable.includes(displayCurrency) ? usable : [displayCurrency, ...usable];
  const next = list[(list.indexOf(displayCurrency) + 1) % list.length];
  if (list.length < 2) return null;
  return (
    <button
      type="button"
      className="currency-toggle"
      aria-label={`Showing amounts in ${displayCurrency}. Switch to ${next}`}
      onClick={() => {
        haptic();
        void setPrefs({ displayCurrency: next });
      }}
    >
      <span className="currency-toggle-code">{displayCurrency}</span>
      <ArrowLeftRight size={13} strokeWidth={2.4} aria-hidden />
    </button>
  );
}
