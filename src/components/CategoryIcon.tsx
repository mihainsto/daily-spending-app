import { Bus, Ellipsis, ShoppingBasket, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { CATEGORY_BY_ID, type CategoryId } from '../lib/categories';

export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  food: UtensilsCrossed,
  groceries: ShoppingBasket,
  transport: Bus,
  other: Ellipsis,
};

/** Filled rounded-square glyph like iOS Settings icons. */
export function CategoryIcon({ id, size = 30 }: { id: CategoryId; size?: number }) {
  const Icon = CATEGORY_ICONS[id];
  return (
    <span
      className="cat-icon"
      style={{ width: size, height: size, background: CATEGORY_BY_ID[id].color, borderRadius: size * 0.26 }}
      aria-hidden
    >
      <Icon size={size * 0.56} strokeWidth={2.2} color="#fff" />
    </span>
  );
}
