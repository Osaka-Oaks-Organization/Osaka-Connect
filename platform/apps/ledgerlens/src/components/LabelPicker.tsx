'use client';

import React, { useState, useEffect } from 'react';
import { Check, Plus, X, Tag } from 'lucide-react';

export interface TransactionLabel {
  id: string;
  name: string;
  color: string;
  icon?: string;
  type: 'category' | 'tag' | 'tax_deduction' | 'flag';
  taxCategory?: string;
  deductible: boolean;
  requiresReceipt: boolean;
  isSystemLabel: boolean;
  usageCount: number;
}

interface LabelPickerProps {
  transactionId: string;
  selectedLabels: TransactionLabel[];
  onLabelsChange: (labels: TransactionLabel[]) => void;
  allowCreate?: boolean;
  className?: string;
}

export function LabelPicker({
  transactionId,
  selectedLabels,
  onLabelsChange,
  allowCreate = true,
  className = ''
}: LabelPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allLabels, setAllLabels] = useState<TransactionLabel[]>([]);
  const [filteredLabels, setFilteredLabels] = useState<TransactionLabel[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchLabels();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredLabels(allLabels);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = allLabels.filter(label =>
        label.name.toLowerCase().includes(query) ||
        label.taxCategory?.toLowerCase().includes(query)
      );
      
      // Sort by usage frequency
      filtered.sort((a, b) => b.usageCount - a.usageCount);
      
      setFilteredLabels(filtered);
    }
  }, [searchQuery, allLabels]);

  const fetchLabels = async () => {
    try {
      const response = await fetch('/api/labels');
      if (response.ok) {
        const data = await response.json();
        setAllLabels(data.labels);
        setFilteredLabels(data.labels);
      }
    } catch (error) {
      console.error('Failed to fetch labels:', error);
    }
  };

  const toggleLabel = async (label: TransactionLabel) => {
    const isSelected = selectedLabels.some(l => l.id === label.id);
    
    try {
      if (isSelected) {
        // Remove label
        await fetch(`/api/transactions/${transactionId}/labels/${label.id}`, {
          method: 'DELETE'
        });
        onLabelsChange(selectedLabels.filter(l => l.id !== label.id));
      } else {
        // Add label
        await fetch(`/api/transactions/${transactionId}/labels`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ labelId: label.id })
        });
        onLabelsChange([...selectedLabels, label]);
      }
      
      // Update usage count
      setAllLabels(prev =>
        prev.map(l =>
          l.id === label.id
            ? { ...l, usageCount: l.usageCount + (isSelected ? -1 : 1) }
            : l
        )
      );
    } catch (error) {
      console.error('Failed to toggle label:', error);
    }
  };

  const createLabel = async () => {
    if (!searchQuery.trim() || !allowCreate) return;
    
    setIsCreating(true);
    try {
      const response = await fetch('/api/labels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: searchQuery.trim(),
          color: generateColor(searchQuery),
          type: 'category',
          deductible: false,
          requiresReceipt: false
        })
      });
      
      if (response.ok) {
        const newLabel = await response.json();
        setAllLabels(prev => [...prev, newLabel]);
        await toggleLabel(newLabel);
        setSearchQuery('');
      }
    } catch (error) {
      console.error('Failed to create label:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const generateColor = (name: string): string => {
    const colors = [
      '#10b981', '#3b82f6', '#f59e0b', '#8b5cf6',
      '#ec4899', '#06b6d4', '#ef4444', '#a855f7'
    ];
    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const isSelected = (label: TransactionLabel) =>
    selectedLabels.some(l => l.id === label.id);

  return (
    <div className={`relative ${className}`}>
      {/* Selected labels display */}
      <div className="flex flex-wrap gap-2 mb-2">
        {selectedLabels.map(label => (
          <span
            key={label.id}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-white"
            style={{
              backgroundColor: label.color,
              borderLeft: `4px solid ${label.color}`
            }}
          >
            <Tag className="w-3 h-3" />
            {label.name}
            <button
              onClick={() => toggleLabel(label)}
              className="ml-1 hover:bg-white/20 rounded p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      {/* Dropdown trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
      >
        <Plus className="w-4 h-4" />
        Add Label
      </button>

      {/* Dropdown panel */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-20">
            {/* Search input */}
            <div className="p-3 border-b border-gray-200">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search or create label..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            </div>

            {/* Labels list */}
            <div className="max-h-64 overflow-y-auto p-2">
              {filteredLabels.length === 0 && !allowCreate && (
                <div className="px-3 py-2 text-sm text-gray-500 text-center">
                  No labels found
                </div>
              )}

              {filteredLabels.length === 0 && allowCreate && searchQuery.trim() && (
                <button
                  onClick={createLabel}
                  disabled={isCreating}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-gray-100 rounded-md"
                >
                  <Plus className="w-4 h-4 text-blue-600" />
                  <span>
                    Create <strong>{searchQuery}</strong>
                  </span>
                </button>
              )}

              {filteredLabels.map(label => (
                <button
                  key={label.id}
                  onClick={() => toggleLabel(label)}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm text-left hover:bg-gray-50 rounded-md"
                  style={{
                    borderLeft: `4px solid ${label.color}`
                  }}
                >
                  <div
                    className="w-4 h-4 rounded border-2 flex items-center justify-center"
                    style={{
                      borderColor: label.color,
                      backgroundColor: isSelected(label) ? label.color : 'white'
                    }}
                  >
                    {isSelected(label) && <Check className="w-3 h-3 text-white" />}
                  </div>

                  <div className="flex-1">
                    <div className="font-medium">{label.name}</div>
                    {label.taxCategory && (
                      <div className="text-xs text-gray-500">
                        {label.taxCategory}
                        {label.deductible && (
                          <span className="ml-2 text-green-600">
                            Deductible
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {label.requiresReceipt && (
                    <span className="text-xs text-orange-600">
                      Receipt req.
                    </span>
                  )}

                  <span className="text-xs text-gray-400">
                    {label.usageCount}
                  </span>
                </button>
              ))}
            </div>

            {/* Footer actions */}
            {allowCreate && (
              <div className="p-2 border-t border-gray-200">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    // Navigate to label management
                    window.location.href = '/workspace/settings/labels';
                  }}
                  className="w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md"
                >
                  Manage labels
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
