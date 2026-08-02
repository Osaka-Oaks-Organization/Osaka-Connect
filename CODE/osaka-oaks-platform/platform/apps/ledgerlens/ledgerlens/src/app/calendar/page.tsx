'use client';

import { useState } from 'react';
import { CalendarView } from '@/components/calendar/CalendarView';
import { TaskList } from '@/components/calendar/TaskList';
import { CalendarItemDialog } from '@/components/calendar/CalendarItemDialog';
import { TemplateWizard } from '@/components/calendar/TemplateWizard';
import type { CalendarItem } from '@/types/calendar';

export default function CalendarPage() {
  const [view, setView] = useState<'calendar' | 'tasks'>('calendar');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showTemplateWizard, setShowTemplateWizard] = useState(false);
  const [editingItem, setEditingItem] = useState<CalendarItem | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleItemSaved = () => {
    setEditingItem(null);
    setShowAddDialog(false);
    setRefreshKey(prev => prev + 1);
  };

  const handleItemClick = (item: CalendarItem) => {
    setEditingItem(item);
    setShowAddDialog(true);
  };

  const handleTemplateApplied = () => {
    setShowTemplateWizard(false);
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Calendar</h1>
            <p className="text-sm text-gray-600 mt-1">
              Manage events, tasks, deadlines and milestones
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex bg-white rounded-lg border border-gray-200">
              <button
                onClick={() => setView('calendar')}
                className={`px-4 py-2 text-sm font-medium rounded-l-lg transition-colors ${
                  view === 'calendar'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                📅 Calendar
              </button>
              <button
                onClick={() => setView('tasks')}
                className={`px-4 py-2 text-sm font-medium rounded-r-lg transition-colors ${
                  view === 'tasks'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                ✓ Tasks
              </button>
            </div>

            {/* Actions */}
            <button
              onClick={() => setShowTemplateWizard(true)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              📋 Use Template
            </button>

            <button
              onClick={() => {
                setEditingItem(null);
                setShowAddDialog(true);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              + Add Item
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow">
          {view === 'calendar' ? (
            <CalendarView
              key={refreshKey}
              onItemClick={handleItemClick}
            />
          ) : (
            <TaskList
              key={refreshKey}
              onItemClick={handleItemClick}
            />
          )}
        </div>
      </div>

      {/* Dialogs */}
      {showAddDialog && (
        <CalendarItemDialog
          item={editingItem}
          onClose={() => {
            setShowAddDialog(false);
            setEditingItem(null);
          }}
          onSave={handleItemSaved}
        />
      )}

      {showTemplateWizard && (
        <TemplateWizard
          onClose={() => setShowTemplateWizard(false)}
          onApply={handleTemplateApplied}
        />
      )}
    </div>
  );
}
