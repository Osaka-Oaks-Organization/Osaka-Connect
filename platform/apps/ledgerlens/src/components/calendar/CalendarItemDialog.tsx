'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import type { CalendarItem, CalendarItemType } from '@/types/calendar';

interface Props {
  item: CalendarItem | null;
  onClose: () => void;
  onSave: () => void;
}

export function CalendarItemDialog({ item, onClose, onSave }: Props) {
  const [formData, setFormData] = useState({
    type: 'event' as CalendarItemType,
    title: '',
    description: '',
    startAt: '',
    endAt: '',
    dueAt: '',
    allDay: false,
    priority: 0,
    location: '',
    meetingUrl: '',
    recurrenceRule: '',
    amountCents: '',
    direction: '' as 'income' | 'expense' | 'debt' | '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setFormData({
        type: item.type,
        title: item.title,
        description: item.description || '',
        startAt: item.startAt ? format(new Date(item.startAt), "yyyy-MM-dd'T'HH:mm") : '',
        endAt: item.endAt ? format(new Date(item.endAt), "yyyy-MM-dd'T'HH:mm") : '',
        dueAt: item.dueAt ? format(new Date(item.dueAt), "yyyy-MM-dd'T'HH:mm") : '',
        allDay: item.allDay,
        priority: item.priority,
        location: item.location || '',
        meetingUrl: item.meetingUrl || '',
        recurrenceRule: item.recurrenceRule || '',
        amountCents: item.amountCents ? String(item.amountCents) : '',
        direction: item.direction || '',
      });
    }
  }, [item]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        ...formData,
        amountCents: formData.amountCents ? parseInt(formData.amountCents) : undefined,
        direction: formData.direction || undefined,
      };

      const url = item
        ? `http://localhost:3002/api/calendar/items/${item.id}`
        : 'http://localhost:3002/api/calendar/items';

      const method = item ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'demo-user', // TODO: Replace with actual user ID
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Failed to save item');
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!item || !confirm('Are you sure you want to delete this item?')) return;

    try {
      setSaving(true);
      const response = await fetch(
        `http://localhost:3002/api/calendar/items/${item.id}`,
        {
          method: 'DELETE',
          headers: {
            'x-user-id': 'demo-user',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to delete item');
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setSaving(false);
    }
  };

  const showStartEnd = formData.type === 'event';
  const showDue = ['task', 'deadline', 'due_date'].includes(formData.type);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {item ? 'Edit Item' : 'Add Item'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="px-6 py-4 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value as CalendarItemType })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="event">Event</option>
                <option value="task">Task</option>
                <option value="deadline">Deadline</option>
                <option value="reminder">Reminder</option>
                <option value="milestone">Milestone</option>
                <option value="due_date">Due Date</option>
              </select>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                maxLength={200}
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
              />
            </div>

            {/* Date/Time Fields */}
            <div className="grid grid-cols-2 gap-4">
              {showStartEnd && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.startAt}
                      onChange={(e) =>
                        setFormData({ ...formData, startAt: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.endAt}
                      onChange={(e) =>
                        setFormData({ ...formData, endAt: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </>
              )}

              {showDue && (
                <div className={showStartEnd ? '' : 'col-span-2'}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.dueAt}
                    onChange={(e) =>
                      setFormData({ ...formData, dueAt: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              )}
            </div>

            {/* All Day */}
            {showStartEnd && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="allDay"
                  checked={formData.allDay}
                  onChange={(e) =>
                    setFormData({ ...formData, allDay: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="allDay" className="ml-2 text-sm text-gray-700">
                  All day event
                </label>
              </div>
            )}

            {/* Priority */}
            {showDue && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: parseInt(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={0}>None</option>
                  <option value={1}>🟢 Low</option>
                  <option value={2}>🟡 Medium</option>
                  <option value={3}>🔴 High</option>
                </select>
              </div>
            )}

            {/* Location & Meeting URL */}
            {showStartEnd && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Conference Room A"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Meeting URL
                  </label>
                  <input
                    type="url"
                    value={formData.meetingUrl}
                    onChange={(e) =>
                      setFormData({ ...formData, meetingUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="https://zoom.us/..."
                  />
                </div>
              </>
            )}

            {/* Financial Fields */}
            {formData.type === 'due_date' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    value={formData.amountCents ? formData.amountCents / 100 : ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        amountCents: e.target.value
                          ? String(parseFloat(e.target.value) * 100)
                          : '',
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Direction
                  </label>
                  <select
                    value={formData.direction}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        direction: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">None</option>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                    <option value="debt">Debt</option>
                  </select>
                </div>
              </div>
            )}

            {/* Recurrence */}
            <details>
              <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                Advanced: Recurrence
              </summary>
              <div className="mt-2">
                <input
                  type="text"
                  value={formData.recurrenceRule}
                  onChange={(e) =>
                    setFormData({ ...formData, recurrenceRule: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., FREQ=WEEKLY;BYDAY=MO,WE,FR"
                />
                <p className="text-xs text-gray-500 mt-1">
                  RFC 5545 format (e.g., FREQ=WEEKLY;BYDAY=MO for every Monday)
                </p>
              </div>
            </details>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center justify-between">
            <div>
              {item && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                >
                  Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : item ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
