'use client';

import { useState, useEffect } from 'react';
import { format, addDays } from 'date-fns';
import type { CalendarTemplate, CalendarTemplateItem } from '@/types/calendar';

interface Props {
  onClose: () => void;
  onApply: () => void;
}

export function TemplateWizard({ onClose, onApply }: Props) {
  const [templates, setTemplates] = useState<CalendarTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [templateItems, setTemplateItems] = useState<CalendarTemplateItem[]>([]);
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (selectedTemplate) {
      fetchTemplateItems();
    }
  }, [selectedTemplate]);

  async function fetchTemplates() {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3002/api/calendar/templates');

      if (response.ok) {
        const data = await response.json();
        setTemplates(data.templates || []);
      }
    } catch (err) {
      console.error('Failed to fetch templates:', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchTemplateItems() {
    // Note: This would require a new API endpoint
    // For now, we'll show a preview based on the template description
    setTemplateItems([]);
  }

  async function handleApply() {
    if (!selectedTemplate) return;

    try {
      setApplying(true);
      setError(null);

      const response = await fetch(
        `http://localhost:3002/api/calendar/templates/${selectedTemplate}/apply`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': 'demo-user', // TODO: Replace with actual user ID
          },
          body: JSON.stringify({
            startDate,
            options: {
              includeReminders: true,
              skipWeekends: false,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to apply template');
      }

      onApply();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setApplying(false);
    }
  }

  const selectedTemplateData = templates.find((t) => t.id === selectedTemplate);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Apply Template</h2>
              <p className="text-sm text-gray-600 mt-1">
                Auto-scaffold your calendar with predefined schedules
              </p>
            </div>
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
        <div className="px-6 py-4">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading templates...</div>
          ) : templates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">📋</div>
              <div className="font-medium">No templates available</div>
              <div className="text-sm">Templates will appear here once created</div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Template Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Template
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => setSelectedTemplate(template.id)}
                      className={`
                        text-left p-4 border-2 rounded-lg transition-all
                        ${
                          selectedTemplate === template.id
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }
                      `}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-semibold text-gray-900">
                            {template.name}
                          </div>
                          {template.description && (
                            <div className="text-sm text-gray-600 mt-1">
                              {template.description}
                            </div>
                          )}
                          {template.category && (
                            <div className="inline-block mt-2 px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded">
                              {template.category}
                            </div>
                          )}
                        </div>
                        {selectedTemplate === template.id && (
                          <div className="text-blue-600 text-xl">✓</div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Start Date */}
              {selectedTemplate && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      All items in the template will be scheduled relative to this date
                    </p>
                  </div>

                  {/* Preview */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold text-gray-900 mb-3">Preview</h3>
                    <div className="space-y-2">
                      <div className="text-sm text-gray-700">
                        <strong>Template:</strong> {selectedTemplateData?.name}
                      </div>
                      <div className="text-sm text-gray-700">
                        <strong>Start Date:</strong>{' '}
                        {format(new Date(startDate), 'MMMM d, yyyy')}
                      </div>
                      {selectedTemplateData?.description && (
                        <div className="text-sm text-gray-600 mt-2">
                          {selectedTemplateData.description}
                        </div>
                      )}
                    </div>

                    {/* Example schedule preview */}
                    <div className="mt-4 space-y-2">
                      <div className="text-xs font-medium text-gray-500 uppercase">
                        Items that will be created:
                      </div>
                      {[
                        { offset: 0, title: 'Template start milestone' },
                        { offset: 1, title: 'Initial setup task' },
                        { offset: 7, title: 'Week 1 checkpoint' },
                        { offset: 14, title: 'Week 2 review' },
                      ].map((item, index) => (
                        <div
                          key={index}
                          className="text-sm bg-white border border-gray-200 rounded px-3 py-2"
                        >
                          <span className="text-gray-600">
                            {format(
                              addDays(new Date(startDate), item.offset),
                              'MMM d'
                            )}
                          </span>
                          <span className="mx-2 text-gray-400">•</span>
                          <span className="text-gray-900">{item.title}</span>
                        </div>
                      ))}
                      <div className="text-xs text-gray-500 italic">
                        Preview only - actual items may vary
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={applying}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!selectedTemplate || applying}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {applying ? 'Applying...' : 'Apply Template'}
          </button>
        </div>
      </div>
    </div>
  );
}
