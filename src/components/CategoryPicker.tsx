import { CATEGORIES, type CategoryId } from '../lib/categories';
import { haptic } from '../lib/haptics';
import { CATEGORY_ICONS } from './CategoryIcon';

export function CategoryPicker({ value, onChange }: { value: CategoryId; onChange: (id: CategoryId) => void }) {
  return (
    <div className="cat-picker" role="radiogroup" aria-label="Category">
      {CATEGORIES.map((c) => {
        const Icon = CATEGORY_ICONS[c.id];
        const active = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={active}
            className={`cat-option${active ? ' is-active' : ''}`}
            style={{ ['--c' as string]: c.color }}
            onClick={() => {
              if (!active) haptic();
              onChange(c.id);
            }}
          >
            <span className="cat-option-icon">
              <Icon size={22} strokeWidth={2.1} />
            </span>
            <span className="cat-option-label">{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}
