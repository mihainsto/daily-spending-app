import { ArrowLeftRight } from 'lucide-react';
import { setPrefs } from '../db';
import { usePrefs } from '../hooks/data';
import { haptic } from '../lib/haptics';
import { otherCurrency } from '../lib/money';

/** Quick switch for the app-wide display currency. */
export function CurrencyToggle() {
  const { displayCurrency } = usePrefs();
  return (
    <button
      type="button"
      className="currency-toggle"
      aria-label={`Showing amounts in ${displayCurrency}. Switch to ${otherCurrency(displayCurrency)}`}
      onClick={() => {
        haptic();
        void setPrefs({ displayCurrency: otherCurrency(displayCurrency) });
      }}
    >
      <span className="currency-toggle-code">{displayCurrency}</span>
      <ArrowLeftRight size={13} strokeWidth={2.4} aria-hidden />
    </button>
  );
}
