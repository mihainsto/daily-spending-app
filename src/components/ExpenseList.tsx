import { useState } from 'react';
import { deleteExpense, type Expense } from '../db';
import { EditExpenseSheet } from './EditExpenseSheet';
import { ExpenseRow } from './ExpenseRow';

interface Props {
  expenses: Expense[];
  detail?: (e: Expense) => string | undefined;
}

export function ExpenseList({ expenses, detail }: Props) {
  const [editing, setEditing] = useState<Expense | null>(null);
  return (
    <>
      <div className="group-body expense-list">
        {expenses.map((e) => (
          <ExpenseRow
            key={e.id}
            expense={e}
            detail={detail?.(e)}
            onEdit={() => setEditing(e)}
            onDelete={() => void deleteExpense(e.id!)}
          />
        ))}
      </div>
      <EditExpenseSheet expense={editing} onClose={() => setEditing(null)} />
    </>
  );
}
