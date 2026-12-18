import { CalendarDays, ChartPie, CirclePlus, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/', label: 'Today', Icon: CirclePlus, end: true },
  { to: '/month', label: 'Calendar', Icon: CalendarDays },
  { to: '/stats', label: 'Stats', Icon: ChartPie },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => `tab${isActive ? ' is-active' : ''}`}>
          <Icon size={25} strokeWidth={1.9} aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
