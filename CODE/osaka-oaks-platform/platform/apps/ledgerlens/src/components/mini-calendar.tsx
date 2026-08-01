'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useSession } from 'next-auth/react';
import {
  civilDate,
  itemDateKey,
  monthMatrix,
  type CalendarItem,
  type CalendarItemType,
} from '@/domain/calendar';
import { colorForTag, formatHashtag, slugifyTag } from '@/domain/tags';
import { isAuthenticatedStatus } from '@/lib/client-persist';

const STORAGE_KEY = 'ledgerlens.calendar.v1';
const EVENT = 'ledgerlens:calendar-changed';

function uid() {
  return crypto.randomUUID();
}

function saveLocal(items: CalendarItem[], allowed: boolean) {
  if (!allowed) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

function typeColor(type: CalendarItemType): string {
  switch (type) {
    case 'deadline':
      return '#9f1239';
    case 'task':
      return '#075985';
    case 'reminder':
      return '#92400e';
    case 'milestone':
      return '#065f46';
    default:
      return '#3730a3';
  }
}

export function useCalendarStore() {
  const { data: session, status } = useSession();
  const personId = session?.user?.personId ?? session?.user?.id ?? null;
  const canPersist = isAuthenticatedStatus(status) && Boolean(personId);
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const refresh = useCallback(async () => {
    if (status === 'loading') return;
    if (canPersist) {
      try {
        const res = await fetch('/api/calendar/items', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as { items?: CalendarItem[] };
          const remote = data.items ?? [];
          setItems(remote);
          saveLocal(remote, true);
          setHydrated(true);
          return;
        }
      } catch {
        // keep empty — do not restore anonymous browser drafts
      }
    }
    // Calendar data is account-owned; never display anonymous local drafts.
    localStorage.removeItem(STORAGE_KEY);
    setItems([]);
    setHydrated(true);
  }, [canPersist, status]);

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [refresh]);

  const upsert = useCallback(
    async (partial: Omit<CalendarItem, 'id'> & { id?: string }) => {
      if (!canPersist) return null;
      const isUpdate = Boolean(partial.id);
      const item: CalendarItem = {
        ...partial,
        id: partial.id ?? uid(),
        tags: (partial.tags ?? []).map(slugifyTag).filter(Boolean),
        allDay: partial.allDay ?? true,
        status: partial.status ?? 'pending',
        priority: partial.priority ?? 0,
        source: partial.source ?? 'manual',
        personId: personId ?? null,
      };

      setItems((prev) => {
        const next = [item, ...prev.filter((i) => i.id !== item.id)];
        saveLocal(next, true);
        return next;
      });

      try {
        await fetch('/api/calendar/items', {
          method: isUpdate ? 'PATCH' : 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(item),
        });
      } catch (err) {
        console.error('[calendar] persist failed', err);
      }
      return item;
    },
    [personId, canPersist],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!canPersist) return;
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== id);
        saveLocal(next, true);
        return next;
      });
      try {
        await fetch(`/api/calendar/items/${id}`, { method: 'DELETE' });
      } catch (err) {
        console.error('[calendar] delete failed', err);
      }
    },
    [canPersist],
  );

  const complete = useCallback(
    async (id: string) => {
      const existing = items.find((i) => i.id === id);
      if (!existing) return;
      await upsert({
        ...existing,
        id,
        status: existing.status === 'completed' ? 'pending' : 'completed',
      });
    },
    [items, upsert],
  );

  return { items, hydrated, upsert, remove, complete, refresh, personId };
}

export function MiniCalendar() {
  const { items, hydrated, upsert, remove, complete } = useCalendarStore();
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(
    () => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)),
  );
  const [selected, setSelected] = useState(civilDate(today));
  const [open, setOpen] = useState(true);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<CalendarItemType>('deadline');

  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const weeks = useMemo(() => monthMatrix(year, month), [year, month]);
  const monthLabel = cursor.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of items) {
      const key = itemDateKey(item);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [items]);

  const selectedItems = byDay.get(selected) ?? [];

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await upsert({
      type,
      title: title.trim(),
      occursOn: selected,
      dueAt: type === 'event' ? null : `${selected}T23:59:00.000Z`,
      startAt: type === 'event' ? `${selected}T09:00:00.000Z` : null,
      allDay: true,
      status: 'pending',
      priority: type === 'deadline' ? 2 : 0,
      source: 'manual',
      tags: [type, 'calendar'],
    });
    setTitle('');
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold shadow-lg"
      >
        Calendar
      </button>
    );
  }

  return (
    <aside className="fixed bottom-4 right-4 z-40 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-background shadow-xl">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded px-2 text-sm hover:bg-accent"
            onClick={() =>
              setCursor(new Date(Date.UTC(year, month - 1, 1)))
            }
            aria-label="Previous month"
          >
            ‹
          </button>
          <strong className="text-sm">{monthLabel}</strong>
          <button
            type="button"
            className="rounded px-2 text-sm hover:bg-accent"
            onClick={() =>
              setCursor(new Date(Date.UTC(year, month + 1, 1)))
            }
            aria-label="Next month"
          >
            ›
          </button>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/calendar"
            className="text-xs text-muted-foreground hover:text-foreground underline"
          >
            Open
          </a>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setOpen(false)}
          >
            Hide
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 px-2 pt-2 text-center text-[10px] text-muted-foreground">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5 px-2 pb-2">
        {weeks.flat().map((day, idx) => {
          if (!day) return <div key={`e-${idx}`} className="h-8" />;
          const key = day.toISOString().slice(0, 10);
          const count = byDay.get(key)?.length ?? 0;
          const isSelected = key === selected;
          const isToday = key === civilDate(today);
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={
                'relative h-8 rounded text-xs ' +
                (isSelected
                  ? 'bg-foreground text-background'
                  : isToday
                    ? 'bg-accent font-semibold'
                    : 'hover:bg-accent')
              }
            >
              {day.getUTCDate()}
              {count > 0 ? (
                <span
                  className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
                  style={{ backgroundColor: typeColor('deadline') }}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="max-h-40 space-y-2 overflow-y-auto border-t border-border px-3 py-2">
        {!hydrated ? (
          <p className="text-xs text-muted-foreground">Loading…</p>
        ) : selectedItems.length === 0 ? (
          <p className="text-xs text-muted-foreground">No items on {selected}</p>
        ) : (
          selectedItems.map((item) => {
            const chip = colorForTag(item.type);
            return (
              <div key={item.id} className="rounded-md border border-border p-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium leading-tight">{item.title}</p>
                    <span
                      className="mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: chip.bg, color: chip.fg }}
                    >
                      {formatHashtag(item.type)}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="text-[10px] underline"
                      onClick={() => void complete(item.id)}
                    >
                      {item.status === 'completed' ? 'Undo' : 'Done'}
                    </button>
                    <button
                      type="button"
                      className="text-[10px] text-destructive underline"
                      onClick={() => void remove(item.id)}
                    >
                      Del
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={onAdd} className="space-y-2 border-t border-border p-3">
        <div className="flex gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CalendarItemType)}
            className="rounded border border-input bg-background px-2 py-1 text-xs"
          >
            <option value="deadline">Deadline</option>
            <option value="task">Task</option>
            <option value="event">Event</option>
            <option value="reminder">Reminder</option>
            <option value="milestone">Milestone</option>
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`Add on ${selected}`}
            className="min-w-0 flex-1 rounded border border-input bg-background px-2 py-1 text-xs"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded bg-primary px-2 py-1.5 text-xs font-semibold text-primary-foreground"
        >
          Save to calendar
        </button>
      </form>
    </aside>
  );
}
