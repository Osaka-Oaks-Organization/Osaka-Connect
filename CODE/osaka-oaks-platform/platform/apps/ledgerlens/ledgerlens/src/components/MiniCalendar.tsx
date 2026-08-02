'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, addMonths, subMonths } from 'date-fns';
import { apiClient } from '@/lib/api-client';

interface CalendarItem {
  id: string;
  type: 'event' | 'task' | 'deadline' | 'reminder' | 'milestone' | 'due_date';
  title: string;
  startAt?: string;
  dueAt?: string;
  status: string;
}

export function MiniCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    if (status !== 'loading') {
      fetchItems();
    }
  }, [currentMonth, session, status]);

  async function fetchItems() {
    if (!session?.user?.personId) {
      setError('Please sign in to view calendar');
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
      setError('Failed to load calendar');
    } finally {
      setLoading(false);
    }
  }

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const getItemsForDate = (date: Date) => {
    return items.filter(item => {
      const itemDate = item.startAt || item.dueAt;
      if (!itemDate) return false;
      return format(new Date(itemDate), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd');
    });
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="p-1 hover:bg-gray-100 rounded"
        >
          ←
        </button>
        
        <h3 className="text-lg font-semibold">
          {format(currentMonth, 'MMMM yyyy')}
        </h3>
        
        <button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="p-1 hover:bg-gray-100 rounded"
        >
          →
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="font-medium text-gray-600 py-2">
            {day}
          </div>
        ))}
        
        {days.map(day => {
          const dayItems = getItemsForDate(day);
          const hasItems = dayItems.length > 0;
          const isCurrentDay = isToday(day);
          const isCurrentMonth = isSameMonth(day, currentMonth);
          
          return (
            <button
              key={day.toISOString()}
              onClick={() => setSelectedDate(day)}
              className={`
                relative p-2 rounded hover:bg-gray-50 transition-colors
                ${!isCurrentMonth ? 'text-gray-300' : ''}
                ${isCurrentDay ? 'bg-blue-100 font-bold text-blue-900' : ''}
                ${hasItems ? 'ring-1 ring-blue-300' : ''}
              `}
            >
              <div className="text-sm">{format(day, 'd')}</div>
              {hasItems && (
                <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                  <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedDate && (
        <div className="mt-4 border-t pt-4">
          <h4 className="font-semibold mb-2">
            {format(selectedDate, 'MMMM d, yyyy')}
          </h4>
          
          {getItemsForDate(selectedDate).length === 0 ? (
            <p className="text-sm text-gray-500">No items for this day</p>
          ) : (
            <div className="space-y-2">
              {getItemsForDate(selectedDate).map(item => (
                <div
                  key={item.id}
                  className="text-sm p-2 bg-gray-50 rounded border-l-4 border-blue-400"
                >
                  <div className="font-medium">{item.title}</div>
                  <div className="text-xs text-gray-500 capitalize">
                    {item.type} • {item.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-lg">
          <div className="text-sm text-gray-500">Loading...</div>
        </div>
      )}
    </div>
  );
}
