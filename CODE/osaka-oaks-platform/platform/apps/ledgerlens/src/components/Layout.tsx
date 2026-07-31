import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Icon } from './Icon';
import { useTheme } from '../hooks/useTheme';

const links = [
  ['/', 'Dashboard', 'dashboard'],
  ['/transactions', 'Transactions', 'transactions'],
  ['/accounts', 'Accounts', 'accounts'],
  ['/reports', 'Reports', 'reports'],
  ['/settings', 'Settings', 'settings'],
] as const;

export function Layout() {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  return <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white/90 px-4 backdrop-blur dark:border-white/10 dark:bg-[#131a16]/90 lg:hidden">
      <Logo /><button onClick={() => setOpen(true)} aria-label="Open navigation"><Icon name="menu" className="h-6 w-6" /></button>
    </header>
    {open && <button className="fixed inset-0 z-40 bg-black/40 lg:hidden" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-stone-200 bg-white p-5 transition-transform dark:border-white/10 dark:bg-[#131a16] lg:sticky lg:top-0 lg:h-screen ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      <div className="mb-10 flex items-center justify-between"><Logo /><button className="lg:hidden" onClick={() => setOpen(false)}><Icon name="close" className="h-5 w-5" /></button></div>
      <nav className="space-y-1" aria-label="Primary navigation">
        {links.map(([to, label, icon]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-ink text-white dark:bg-brand-400 dark:text-ink' : 'text-stone-500 hover:bg-stone-100 hover:text-ink dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white'}`}><Icon name={icon} className="h-5 w-5" />{label}</NavLink>)}
      </nav>
      <div className="mt-auto rounded-2xl bg-stone-100 p-3 dark:bg-white/5">
        <button onClick={toggleTheme} className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-sm font-medium" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          <span className="flex items-center gap-3"><Icon name={theme === 'dark' ? 'moon' : 'sun'} className="h-5 w-5" />{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
          <span className="relative h-6 w-11 rounded-full bg-stone-300 dark:bg-brand-500"><span className="absolute left-1 top-1 h-4 w-4 rounded-full bg-white transition-transform dark:translate-x-5" /></span>
        </button>
      </div>
    </aside>
    <main className="min-w-0 p-4 sm:p-6 lg:p-9"><Outlet /></main>
  </div>;
}

function Logo() { return <div className="flex items-center gap-2.5 font-bold tracking-tight"><span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-brand-400 dark:bg-brand-400 dark:text-ink">L</span><span className="text-lg">LedgerLens</span></div>; }
