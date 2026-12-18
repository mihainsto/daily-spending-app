export type CategoryId = 'food' | 'groceries' | 'transport' | 'other';

export interface Category {
  id: CategoryId;
  label: string;
  /** CSS variable holding the category colour. */
  color: string;
}

export const CATEGORIES: Category[] = [
  { id: 'food', label: 'Food', color: 'var(--orange)' },
  { id: 'groceries', label: 'Groceries', color: 'var(--green)' },
  { id: 'transport', label: 'Transport', color: 'var(--blue)' },
  { id: 'other', label: 'Other', color: 'var(--gray)' },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  Category
>;
