'use client';

import { useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useCalendarStore } from '@/components/mini-calendar';
import {
  civilDate,
  itemDateKey,
  type CalendarItem,
  type CalendarItemStatus,
  type CalendarItemType,
} from '@/domain/calendar';

const TYPES: CalendarItemType[] = [
  'event',
  'task',
  'deadline',
  'reminder',
  'milestone',
];

function titleCase(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function CalendarPage() {
  const { status } = useSession();
  const { items, hydrated, upsert, remove, complete } = useCalendarStore();
  const [editing, setEditing] = useState<CalendarItem | null>(null);
  const [type, setType] = useState<CalendarItemType>('event');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(civilDate());
  const [time, setTime] = useState('09:00');
  const [priority, setPriority] = useState(0);
  const [location, setLocation] = useState('');
  const [filter, setFilter] = useState<'open' | 'all' | CalendarItemType>('open');

  const visible = useMemo(
    () =>
      [...items]
        .filter((item) => {
          if (filter === 'all') return true;
          if (filter === 'open') return item.status !== 'completed' && item.status !== 'cancelled';
          return item.type === filter;
        })
        .sort((a, b) => itemDateKey(a).localeCompare(itemDateKey(b))),
    [filter, items],
  );

  function resetForm() {
    setEditing(null);
    setType('event');
    setTitle('');
    setDescription('');
    setDate(civilDate());
    setTime('09:00');
    setPriority(0);
    setLocation('');
  }

  function beginEdit(item: CalendarItem) {
    setEditing(item);
    setType(item.type);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setDate(itemDateKey(item));
    setTime((item.startAt?.slice(11, 16) || item.dueAt?.slice(11, 16) || '09:00'));
    setPriority(item.priority);
    setLocation(item.location ?? '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const at = `${date}T${time}:00.000Z`;
    const isEvent = type === 'event';
    await upsert({
      id: editing?.id,
      personId: editing?.personId,
      type,
      title: title.trim(),
      description: description.trim() || null,
      occursOn: date,
      startAt: isEvent ? at : null,
      endAt: isEvent ? editing?.endAt ?? null : null,
      dueAt: isEvent ? null : at,
      allDay: false,
      status: editing?.status ?? 'pending',
      priority,
      location: location.trim() || null,
      source: editing?.source ?? 'manual',
      sourceId: editing?.sourceId ?? null,
      tags: editing?.tags ?? [type, 'calendar'],
      amountCents: editing?.amountCents ?? null,
      direction: editing?.direction ?? null,
    });
    resetForm();
  }

  if (status === 'loading') {
    return <main className="shell"><p>Loading calendar…</p></main>;
  }
  if (status !== 'authenticated') {
    return (
      <main className="shell">
        <div className="panel">
          <h1>Your calendar</h1>
          <p className="muted">Sign in to view and manage your private calendar.</p>
          <a className="btn btn-primary" href="/login?callbackUrl=/calendar">Sign in</a>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <h1>My calendar</h1>
      <p className="muted">Events, tasks, deadlines, reminders, and milestones are private to your signed-in profile.</p>

      <div className="docs-grid">
        <form className="panel" onSubmit={save}>
          <h2>{editing ? 'Edit item' : 'Add item'}</h2>
          <label>Type<select value={type} onChange={(e) => setType(e.target.value as CalendarItemType)}>{TYPES.map((value) => <option key={value} value={value}>{titleCase(value)}</option>)}</select></label>
          <label>Title<input required value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} /></label>
          <div className="cta-row">
            <label>Date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label>Time<input type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></label>
          </div>
          <div className="cta-row">
            <label>Priority<select value={priority} onChange={(e) => setPriority(Number(e.target.value))}><option value={0}>Normal</option><option value={1}>Low</option><option value={2}>High</option><option value={3}>Urgent</option></select></label>
            <label>Location<input value={location} onChange={(e) => setLocation(e.target.value)} /></label>
          </div>
          <div className="cta-row" style={{ marginTop: '1rem' }}>
            <button className="btn btn-primary" type="submit">{editing ? 'Save changes' : 'Add to calendar'}</button>
            {editing ? <button className="btn btn-ghost" type="button" onClick={resetForm}>Cancel</button> : null}
          </div>
        </form>

        <section className="panel">
          <div className="cta-row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>Schedule</h2>
            <select aria-label="Filter calendar" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
              <option value="open">Open items</option><option value="all">All items</option>
              {TYPES.map((value) => <option key={value} value={value}>{titleCase(value)}</option>)}
            </select>
          </div>
          {!hydrated ? <p className="muted">Loading…</p> : visible.length === 0 ? <p className="muted">No calendar items in this view.</p> : (
            <ul className="amount-list" style={{ listStyle: 'none', padding: 0 }}>
              {visible.map((item) => (
                <li key={item.id} style={{ opacity: item.status === 'completed' ? 0.58 : 1 }}>
                  <strong>{item.title}</strong> <span className="muted">· {titleCase(item.type)} · {itemDateKey(item)} · {titleCase(item.status)}</span>
                  {item.description ? <div className="muted">{item.description}</div> : null}
                  <div className="cta-row" style={{ marginTop: '0.4rem' }}>
                    <button type="button" className="btn btn-ghost" onClick={() => beginEdit(item)}>Edit</button>
                    <button type="button" className="btn btn-ghost" onClick={() => void complete(item.id)}>{item.status === 'completed' ? 'Reopen' : 'Complete'}</button>
                    <button type="button" className="btn btn-ghost" style={{ color: 'var(--danger)' }} onClick={() => void remove(item.id)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
