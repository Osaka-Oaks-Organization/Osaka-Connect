'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { format, isAfter, isBefore, startOfToday } from 'date-fns';
import type { CalendarItem } from '@/types/calendar';
import { apiClient } from '@/lib/api-client';

interface Props {
  onItemClick: (item: CalendarItem) => void;
}

export function TaskList({ onItemClick }: Props) {
  const { data: session, status } = useSession();
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'overdue' | 'today' | 'upcoming'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'loading') {
      fetchItems();
    }
  }, [session, status]);

  async function fetchItems() {
    if (!session?.user?.personId) {
      setError('Please sign in to view your tasks');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await apiClient.get<{ items: CalendarItem[] }>('/calendar/items');

      // Filter for tasks and deadlines only
      const taskItems = (data.items || []).filter(
        (item: CalendarItem) =>
          item.type === 'task' || item.type === 'deadline' || item.type === 'due_date'
      );
      setItems(taskItems);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
      setError('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete(item: CalendarItem) {
    if (!session?.user?.personId) return;

    try {
      await apiClient.post(`/calendar/items/${item.id}/complete`);
      fetchItems(); // Refresh list
    } catch (err) {
      console.error('Failed to complete task:', err);
      setError('Failed to complete task');
    }
  }

  const today = startOfToday();

  const categorizedItems = {
    overdue: items.filter(
      (item) =>
        item.status !== 'completed' &&
        item.dueAt &&
        isBefore(new Date(item.dueAt), today)
    ),
    today: items.filter(
      (item) =>
        item.status !== 'completed' &&
        item.dueAt &&
        format(new Date(item.dueAt), 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')
    ),
    upcoming: items.filter(
      (item) =>
        item.status !== 'completed' &&
        item.dueAt &&
        isAfter(new Date(item.dueAt), today)
    ),
    completed: items.filter((item) => item.status === 'completed'),
  };

  const getFilteredItems = () => {
    switch (filter) {
      case 'overdue':
        return categorizedItems.overdue;
      case 'today':
        return categorizedItems.today;
      case 'upcoming':
        return categorizedItems.upcoming;
      default:
        return items.filter((item) => item.status !== 'completed');
    }
  };

  const filteredItems = getFilteredItems();

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 3:
        return 'border-red-500 bg-red-50';
      case 2:
        return 'border-orange-500 bg-orange-50';
      case 1:
        return 'border-yellow-500 bg-yellow-50';
      default:
        return 'border-gray-300 bg-white';
    }
  };

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 3:
        return '🔴 High';
      case 2:
        return '🟡 Medium';
      case 1:
        return '🟢 Low';
      default:
        return '';
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Tasks & Deadlines</h2>
          <p className="text-sm text-gray-600 mt-1">
            {categorizedItems.overdue.length} overdue •{' '}
            {categorizedItems.today.length} due today •{' '}
            {categorizedItems.upcoming.length} upcoming
          </p>
        </div>

        {loading && <div className="text-sm text-gray-500">Loading...</div>}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200">
        {[
          { key: 'all', label: 'All Active', count: items.filter(i => i.status !== 'completed').length },
          { key: 'overdue', label: 'Overdue', count: categorizedItems.overdue.length },
          { key: 'today', label: 'Today', count: categorizedItems.today.length },
          { key: 'upcoming', label: 'Upcoming', count: categorizedItems.upcoming.length },
        ].map(({ key, label, count }) => (
          <button
            key={key}
            onClick={() => setFilter(key as any)}
            className={`
              px-4 py-2 text-sm font-medium border-b-2 transition-colors
              ${
                filter === key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }
            `}
          >
            {label} ({count})
          </button>
        ))}
      </div>

      {/* Task List */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <div className="text-4xl mb-2">✓</div>
          <div className="text-lg font-medium">No tasks here</div>
          <div className="text-sm">
            {filter === 'all' ? 'All caught up!' : `No ${filter} tasks`}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isOverdue =
              item.dueAt && isBefore(new Date(item.dueAt), today);

            return (
              <div
                key={item.id}
                className={`
                  border-l-4 rounded-lg p-4 transition-all hover:shadow-md
                  ${getPriorityColor(item.priority)}
                  ${isOverdue ? 'border-red-600' : ''}
                `}
              >
                <div className="flex items-start gap-3">
                  {/* Checkbox */}
                  <button
                    onClick={() => handleComplete(item)}
                    className={`
                      mt-1 flex-shrink-0 w-5 h-5 rounded border-2 transition-colors
                      ${
                        item.status === 'completed'
                          ? 'bg-green-500 border-green-500'
                          : 'border-gray-300 hover:border-green-500'
                      }
                    `}
                  >
                    {item.status === 'completed' && (
                      <svg
                        className="w-full h-full text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => onItemClick(item)}
                      className="text-left w-full group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3
                          className={`
                            font-semibold text-gray-900 group-hover:text-blue-600 transition-colors
                            ${item.status === 'completed' ? 'line-through text-gray-500' : ''}
                          `}
                        >
                          {item.title}
                        </h3>
                        {item.priority > 0 && (
                          <span className="text-xs font-medium whitespace-nowrap">
                            {getPriorityLabel(item.priority)}
                          </span>
                        )}
                      </div>

                      {item.description && (
                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}

                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        {item.dueAt && (
                          <span
                            className={isOverdue ? 'text-red-600 font-medium' : ''}
                          >
                            📅 Due {format(new Date(item.dueAt), 'MMM d, yyyy')}
                            {isOverdue && ' (Overdue)'}
                          </span>
                        )}
                        <span className="capitalize">{item.type}</span>
                        {item.amountCents && (
                          <span>
                            💰 ${(item.amountCents / 100).toFixed(2)}
                          </span>
                        )}
                        {item.status === 'in_progress' && (
                          <span className="text-blue-600 font-medium">
                            In Progress
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Completed Section */}
      {categorizedItems.completed.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm font-medium text-gray-600 hover:text-gray-900 py-2">
            Completed ({categorizedItems.completed.length})
          </summary>
          <div className="space-y-2 mt-2">
            {categorizedItems.completed.map((item) => (
              <button
                key={item.id}
                onClick={() => onItemClick(item)}
                className="w-full text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  <span className="text-sm text-gray-600 line-through flex-1">
                    {item.title}
                  </span>
                  {item.completedAt && (
                    <span className="text-xs text-gray-500">
                      {format(new Date(item.completedAt), 'MMM d')}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
