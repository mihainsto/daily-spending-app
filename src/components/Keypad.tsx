import { Delete } from 'lucide-react';
import { haptic } from '../lib/haptics';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];

export function Keypad({ onKey }: { onKey: (key: string) => void }) {
  return (
    <div className="keypad" role="group" aria-label="Amount keypad">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          className={`key${k === 'del' || k === '.' ? ' key-fn' : ''}`}
          aria-label={k === 'del' ? 'Delete' : k === '.' ? 'Decimal point' : k}
          onClick={() => {
            haptic();
            onKey(k);
          }}
        >
          {k === 'del' ? <Delete size={24} strokeWidth={1.8} /> : k}
        </button>
      ))}
    </div>
  );
}
