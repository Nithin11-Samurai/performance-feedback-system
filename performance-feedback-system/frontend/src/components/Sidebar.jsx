import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Sparkles,
  Award,
  NotebookPen,
  ClipboardList,
  ShieldCheck,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/roles';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: null },
  { to: '/skills', label: 'My Skills', icon: Sparkles, roles: null },
  { to: '/certifications', label: 'Certifications', icon: Award, roles: null },
  { to: '/reviews', label: 'Reviews', icon: ClipboardList, roles: null },
  { to: '/team', label: 'My Team', icon: Users, roles: [ROLES.MANAGER, ROLES.ADMIN] },
  { to: '/notes', label: '1:1 Notes', icon: NotebookPen, roles: [ROLES.ADMIN] },
  { to: '/admin/employees', label: 'Employees', icon: ShieldCheck, roles: [ROLES.ADMIN] },
  { to: '/admin/cycles', label: 'Review Cycles', icon: Settings, roles: [ROLES.ADMIN] },
];

/**
 * Renders as a static column on desktop (md+) and as a slide-in drawer with
 * a backdrop on mobile, controlled by `mobileOpen`/`onClose`. Without this,
 * mobile users would have no way to navigate at all.
 */
export default function Sidebar({ mobileOpen = false, onClose = () => {} }) {
  const { user } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user?.role));

  const navContent = (
    <>
      <div className="flex h-16 items-center justify-between gap-2 border-b border-primary-100 px-5 dark:border-primary-900">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-700 font-display text-sm font-semibold text-white">
            PF
          </div>
          <span className="font-display text-lg font-semibold text-primary-800 dark:text-primary-100">
            Performance
          </span>
        </div>
        <button
          onClick={onClose}
          aria-label="Close menu"
          className="rounded-md p-1.5 text-ink-light/50 hover:bg-primary-50 dark:text-ink-dark/50 dark:hover:bg-primary-900/40 md:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-700 text-white'
                  : 'text-ink-light/70 hover:bg-primary-50 dark:text-ink-dark/70 dark:hover:bg-primary-900/40'
              }`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );

  return (
    <>
      {/* Desktop: static column */}
      <aside className="hidden w-60 flex-shrink-0 border-r border-primary-100 bg-surface-light dark:border-primary-900 dark:bg-surface-dark md:flex md:flex-col">
        {navContent}
      </aside>

      {/* Mobile: backdrop + slide-in drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
          <aside className="relative flex h-full w-64 flex-col bg-surface-light shadow-card dark:bg-surface-dark">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
