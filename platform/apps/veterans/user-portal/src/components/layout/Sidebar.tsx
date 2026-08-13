import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Landmark,
  ClipboardList,
  MapPin,
  History,
  User,
  Truck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/claims', label: 'Claims', icon: FileText },
  { to: '/benefits', label: 'Benefits', icon: Landmark },
  { to: '/forms', label: 'VA Forms', icon: ClipboardList },
  { to: '/facilities', label: 'Facilities', icon: MapPin },
  { to: '/service-history', label: 'Service history', icon: History },
  { to: '/track', label: 'Track shipment', icon: Truck },
  { to: '/profile', label: 'Profile', icon: User },
] as const;

export function Sidebar() {
  return (
    <aside
      className="portal-sidebar flex flex-col border-r border-border/80 bg-[#0f1c2e] text-slate-100"
      aria-label="Portal navigation"
    >
      <div className="border-b border-white/10 px-5 py-5">
        <p className="font-display text-xl font-bold tracking-tight text-white">VeteransConnect</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-amber-300/90">
          Customer portal
        </p>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 p-3" aria-label="Primary">
        {NAV.map(({ to, label, icon: Icon }, i) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            style={{ animationDelay: `${i * 40}ms` }}
            className={({ isActive }) =>
              cn(
                'animate-slide-in flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-amber-400/20 text-amber-200'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4 text-xs text-slate-400">
        Sign in via Login.gov or Okta on the main app.
      </div>
    </aside>
  );
}
