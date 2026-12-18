import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';

export function RateBanner({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Link to="/settings" className="banner">
      <Info size={18} strokeWidth={2.2} />
      <span>
        {count} {count === 1 ? 'expense needs' : 'expenses need'} an exchange rate to be shown in this currency.{' '}
        <strong>Set rate</strong>
      </span>
    </Link>
  );
}
