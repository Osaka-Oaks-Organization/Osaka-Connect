'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isSameDay,
} from 'date-fns';
import type { CalendarItem } from '@/types/calendar';
import { apiClient } from '@/lib/api-client';

interface Props {
  onItemClick: (item: CalendarItem) => void;
}

export function CalendarView({ onItemClick }: Props) {
  const { data: session, status } = useSession();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'loading') {
      fetchItems();
    }
  }, [currentMonth, session, status]);

  async function fetchItems() {
    if (!session?.user?.personId) {
      setError('Please sign in to view your calendar');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const start = startOfMonth(currentMonth).toISOString();
      const end = endOfMonth(currentMonth).toISOString();

      const data = await apiClient.get<{ items: CalendarItem[] }>(
        `/calendar/items?start=${start}&end=${end}`
      );

      setItems(data.items || []);
    } catch (err) {
      console.error('Failed to fetch calendar items:', err);
      setError('Failed to load calendar items');
    } finally {
      setLoading(false);
    }
  }

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getItemsForDate = (date: Date) => {
    return items.filter((item) => {
      const itemDate = item.startAt || item.dueAt;
      if (!itemDate) return false;
      return isSameDay(new Date(itemDate), date);
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'event':
        return 'bg-blue-100 border-blue-400 text-blue-800';
      case 'task':
        return 'bg-green-100 border-green-400 text-green-800';
      case 'deadline':
        return 'bg-red-100 border-red-400 text-red-800';
      case 'reminder':
        return 'bg-yellow-100 border-yellow-400 text-yellow-800';
      case 'milestone':
        return 'bg-purple-100 border-purple-400 text-purple-800';
      case 'due_date':
        return 'bg-orange-100 border-orange-400 text-orange-800';
      default:
        return 'bg-gray-100 border-gray-400 text-gray-800';
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Previous month"
          >
            ←
          </button>

          <h2 className="text-2xl font-bold text-gray-900">
            {format(currentMonth, 'MMMM yyyy')}
          </h2>

          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Next month"
          >
            →
          </button>

          <button
            onClick={() => setCurrentMonth(new Date())}
            className="ml-4 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            Today
          </button>
        </div>

        {loading && (
          <div className="text-sm text-gray-500">Loading...</div>
        )}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-px bg-gray-200 border border-gray-200 rounded-lg overflow-hidden">
        {/* Day Headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div
            key={day}
            className="bg-gray-50 py-3 text-center text-sm font-semibold text-gray-700"
          >
            {day}
          </div>
        ))}

        {/* Calendar Days */}
        {days.map((day) => {
          const dayItems = getItemsForDate(day);
          const isCurrentDay = isToday(day);
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isSelected = selectedDate && isSameDay(day, selectedDate);

          return (
            <div
              key={day.toISOString()}
              onClick={() => setSelectedDate(day)}
              className={`
                min-h-[120px] bg-white p-2 cursor-pointer hover:bg-gray-50 transition-colors
                ${!isCurrentMonth ? 'bg-gray-50 text-gray-400' : ''}
                ${isSelected ? 'ring-2 ring-blue-500' : ''}
              `}
            >
              <div className="flex justify-between items-start mb-1">
                <span
                  className={`
                    text-sm font-medium
                    ${isCurrentDay ? 'bg-blue-600 text-white px-2 py-1 rounded-full' : ''}
                  `}
                >
                  {format(day, 'd')}
                </span>
                {dayItems.length > 0 && (
                  <span className="text-xs text-gray-500 font-medium">
                    {dayItems.length}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {dayItems.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onItemClick(item);
                    }}
                    className={`
                      w-full text-left px-2 py-1 rounded text-xs border-l-2
                      ${getTypeColor(item.type)}
                      hover:opacity-80 transition-opacity
                    `}
                  >
                    <div className="font-medium truncate">{item.title}</div>
                    {item.startAt && (
                      <div className="text-xs opacity-75">
                        {format(new Date(item.startAt), 'h:mm a')}
                      </div>
                    )}
                  </button>
                ))}
                {dayItems.length > 3 && (
                  <div className="text-xs text-gray-500 px-2">
                    +{dayItems.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Date Details */}
      {selectedDate && (
        <div className="mt-6 border-t pt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
          </h3>

          {getItemsForDate(selectedDate).length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No items for this day
            </p>
          ) : (
            <div className="space-y-3">
              {getItemsForDate(selectedDate).map((item) => (
                <button
                  key={item.id}
                  onClick={() => onItemClick(item)}
                  className={`
                    w-full text-left p-4 rounded-lg border-l-4
                    ${getTypeColor(item.type)}
                    hover:shadow-md transition-shadow
                  `}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="font-semibold">{item.title}</div>
                      {item.description && (
                        <div className="text-sm mt-1 opacity-75">
                          {item.description}
                        </div>
                      )}
                      <div className="flex items-center gap-3 mt-2 text-xs opacity-75">
                        <span className="capitalize">{item.type}</span>
                        {item.startAt && (
                          <span>{format(new Date(item.startAt), 'h:mm a')}</span>
                        )}
                        {item.location && <span>📍 {item.location}</span>}
                      </div>
                    </div>
                    <div className={`
                      px-2 py-1 rounded text-xs font-medium capitalize
                      ${item.status === 'completed' ? 'bg-green-100 text-green-800' : ''}
                      ${item.status === 'in_progress' ? 'bg-blue-100 text-blue-800' : ''}
                      ${item.status === 'pending' ? 'bg-gray-100 text-gray-800' : ''}
                      ${item.status === 'cancelled' ? 'bg-red-100 text-red-800' : ''}
                    `}>
                      {item.status}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
