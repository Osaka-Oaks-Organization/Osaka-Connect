'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FLAT } from '@/routes/registry';

interface CommandPaletteProps {
  userRoles?: string[];
}

export function CommandPalette({ userRoles = ['user'] }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const availableItems = FLAT.filter(
    (r) => !r.path.includes(':') && (!r.roles || r.roles.some((role) => userRoles.includes(role)))
  );

  const filteredItems = availableItems.filter((item) => {
    const q = query.toLowerCase();
    return (
      item.label.toLowerCase().includes(q) ||
      item.path.toLowerCase().includes(q) ||
      item.keywords?.some((k) => k.toLowerCase().includes(q))
    );
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/50 backdrop-blur-sm">
      <div
        className="w-full max-w-lg rounded-xl border bg-background p-4 shadow-2xl space-y-3"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b pb-2">
          <input
            type="text"
            placeholder="Search routes or jump to page... (⌘K)"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <kbd className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">ESC</kbd>
        </div>

        <div className="max-h-64 overflow-y-auto space-y-1">
          {filteredItems.length === 0 ? (
            <p className="p-3 text-sm text-muted-foreground text-center">
              No matching pages found.
            </p>
          ) : (
            filteredItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  router.push(item.path);
                  setOpen(false);
                }}
                className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm text-left hover:bg-accent transition-colors"
              >
                <div>
                  <span className="font-medium text-foreground">{item.label}</span>
                  {item.group && (
                    <span className="ml-2 text-xs text-muted-foreground">({item.group})</span>
                  )}
                </div>
                <span className="font-mono text-xs text-muted-foreground">{item.path}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
