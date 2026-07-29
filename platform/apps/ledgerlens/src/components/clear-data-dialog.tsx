'use client';

import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';

interface ClearDataDialogProps {
  onConfirm: () => void;
  title: string;
  description: string;
  itemCount?: number;
}

export function ClearDataDialog({
  onConfirm,
  title,
  description,
  itemCount,
}: ClearDataDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleConfirm = () => {
    onConfirm();
    setIsOpen(false);
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn btn-ghost"
        style={{ color: 'var(--danger)' }}
      >
        Clear {itemCount ? `(${itemCount})` : ''}
      </button>
    );
  }

  return (
    <div
      className="dialog-overlay"
      onClick={() => setIsOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <div
        className="dialog-content panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '28rem',
          margin: '1rem',
        }}
      >
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <div
            style={{
              padding: '0.75rem',
              borderRadius: 'var(--radius)',
              backgroundColor: 'rgba(212, 84, 74, 0.1)',
            }}
          >
            <AlertTriangle style={{ color: 'var(--danger)' }} size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 0.5rem', fontFamily: 'var(--font-display)' }}>
              {title}
            </h3>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
              {description}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="btn btn-ghost"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="btn"
            style={{
              backgroundColor: 'var(--danger)',
              color: 'white',
              border: 'none',
            }}
          >
            Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
}
