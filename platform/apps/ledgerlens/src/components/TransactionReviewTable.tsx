import { useState } from 'react';
import { Edit2, Check, X, MapPin, Building2, Calendar, DollarSign, FileText, Save, Trash2, AlertCircle, CheckCircle } from 'lucide-react';

export interface ReviewTransaction {
  id: string;
  date: string; // Military format: YYYY-MM-DD
  authorizedDate?: string;
  merchant: string;
  merchantName?: string;
  description: string;
  location: {
    address?: string;
    city?: string;
    region?: string; // State
    postalCode?: string;
    country?: string;
    lat?: number;
    lon?: number;
    storeNumber?: string;
  };
  amount: number;
  balance?: number;
  transactionType: string;
  category?: string[];
  pending: boolean;
  accountId?: string;
  accountName?: string;
  accountMask?: string;
  documentId?: string;
  documentName?: string;
  notes?: string;
  // Metadata
  confidence?: number; // 0-100
  parseMethod?: 'deterministic' | 'heuristic' | 'llm';
  cardNetwork?: string; // Visa, Mastercard, Amex, Discover
  cardLast4?: string;
  interestRate?: number;
  paymentChannel?: string; // in store, online, mobile
  rawText?: string; // Original text from PDF
}

// Validation regex patterns
const VALIDATION_PATTERNS = {
  date: /^\d{4}-\d{2}-\d{2}$/,
  amount: /^-?\d+(\.\d{1,2})?$/,
  zipCode: /^\d{5}(-\d{4})?$/,
  phone: /^\+?1?\d{10}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  merchant: /^[a-zA-Z0-9\s\-'&.,]+$/,
  cardLast4: /^\d{4}$/,
  interestRate: /^\d+(\.\d{1,2})?%?$/,
};

interface ValidationError {
  field: string;
  message: string;
}

interface TransactionReviewTableProps {
  transactions: ReviewTransaction[];
  accounts?: Array<{ id: string; name: string; mask: string; type: string }>;
  documents?: Array<{ id: string; name: string; date: string }>;
  onConfirm: (transactions: ReviewTransaction[]) => Promise<void>;
  onCancel: () => void;
}

export function TransactionReviewTable({
  transactions: initialTransactions,
  accounts = [],
  documents = [],
  onConfirm,
  onCancel,
}: TransactionReviewTableProps) {
  const [transactions, setTransactions] = useState<ReviewTransaction[]>(initialTransactions);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedTxns, setSelectedTxns] = useState<Set<string>>(
    new Set(transactions.map(t => t.id))
  );
  const [dismissedTxns, setDismissedTxns] = useState<Set<string>>(new Set());

  const validateField = (field: string, value: string): string | null => {
    if (!value && ['date', 'merchant', 'amount'].includes(field)) {
      return 'This field is required';
    }

    switch (field) {
      case 'date':
        if (!VALIDATION_PATTERNS.date.test(value)) {
          return 'Date must be in YYYY-MM-DD format';
        }
        break;
      case 'amount':
        if (!VALIDATION_PATTERNS.amount.test(value)) {
          return 'Invalid amount format (e.g., 123.45 or -123.45)';
        }
        break;
      case 'merchant':
      case 'merchantName':
        if (!VALIDATION_PATTERNS.merchant.test(value)) {
          return 'Merchant name contains invalid characters';
        }
        break;
      case 'location.postalCode':
        if (value && !VALIDATION_PATTERNS.zipCode.test(value)) {
          return 'Invalid ZIP code format';
        }
        break;
      case 'cardLast4':
        if (value && !VALIDATION_PATTERNS.cardLast4.test(value)) {
          return 'Card last 4 must be exactly 4 digits';
        }
        break;
      case 'interestRate':
        if (value && !VALIDATION_PATTERNS.interestRate.test(value.replace('%', ''))) {
          return 'Invalid interest rate format';
        }
        break;
    }

    return null;
  };

  const startEdit = (txnId: string, field: string, currentValue: any) => {
    setEditingId(txnId);
    setEditingField(field);
    setEditValue(String(currentValue || ''));
    setValidationError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingField(null);
    setEditValue('');
    setValidationError(null);
  };

  const saveEdit = (txnId: string, field: string) => {
    // Validate before saving
    const error = validateField(field, editValue);
    if (error) {
      setValidationError(error);
      return;
    }

    setTransactions(prev =>
      prev.map(txn => {
        if (txn.id !== txnId) return txn;

        // Handle nested location fields
        if (field.startsWith('location.')) {
          const locationField = field.replace('location.', '');
          return {
            ...txn,
            location: {
              ...txn.location,
              [locationField]: editValue,
            },
          };
        }

        // Handle amount (convert to number)
        if (field === 'amount') {
          return {
            ...txn,
            [field]: parseFloat(editValue) || 0,
          };
        }

        // Handle interest rate (remove % if present)
        if (field === 'interestRate') {
          return {
            ...txn,
            [field]: parseFloat(editValue.replace('%', '')) || 0,
          };
        }

        return {
          ...txn,
          [field]: editValue,
        };
      })
    );
    cancelEdit();
  };

  const dismissTransaction = (txnId: string) => {
    setDismissedTxns(prev => {
      const next = new Set(prev);
      next.add(txnId);
      return next;
    });
    // Also deselect
    setSelectedTxns(prev => {
      const next = new Set(prev);
      next.delete(txnId);
      return next;
    });
  };

  const undoDismiss = (txnId: string) => {
    setDismissedTxns(prev => {
      const next = new Set(prev);
      next.delete(txnId);
      return next;
    });
  };

  const toggleSelection = (txnId: string) => {
    setSelectedTxns(prev => {
      const next = new Set(prev);
      if (next.has(txnId)) {
        next.delete(txnId);
      } else {
        next.add(txnId);
      }
      return next;
    });
  };

  const handleConfirm = async () => {
    const selectedTransactions = transactions.filter(t => selectedTxns.has(t.id));
    setSaving(true);
    try {
      await onConfirm(selectedTransactions);
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const renderEditableCell = (
    txn: ReviewTransaction,
    field: string,
    value: any,
    type: 'text' | 'date' | 'number' | 'select' = 'text',
    selectOptions?: Array<{ value: string; label: string }>,
    placeholder?: string
  ) => {
    const isEditing = editingId === txn.id && editingField === field;

    if (isEditing) {
      return (
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            {type === 'select' ? (
              <select
                value={editValue}
                onChange={(e) => {
                  setEditValue(e.target.value);
                  setValidationError(null);
                }}
                className={`text-sm border rounded px-2 py-1 focus:outline-none focus:ring-2 ${
                  validationError
                    ? 'border-red-300 focus:ring-red-500'
                    : 'border-blue-300 focus:ring-blue-500'
                }`}
                autoFocus
              >
                <option value="">None</option>
                {selectOptions?.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={type}
                value={editValue}
                onChange={(e) => {
                  setEditValue(e.target.value);
                  setValidationError(null);
                }}
                placeholder={placeholder}
                className={`text-sm border rounded px-2 py-1 w-full focus:outline-none focus:ring-2 ${
                  validationError
                    ? 'border-red-300 focus:ring-red-500'
                    : 'border-blue-300 focus:ring-blue-500'
                }`}
                autoFocus
              />
            )}
            <button
              onClick={() => saveEdit(txn.id, field)}
              className="p-1 text-green-600 hover:text-green-800"
              title="Save"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              onClick={cancelEdit}
              className="p-1 text-red-600 hover:text-red-800"
              title="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {validationError && (
            <div className="flex items-center space-x-1 text-xs text-red-600">
              <AlertCircle className="h-3 w-3" />
              <span>{validationError}</span>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex items-center space-x-2 group">
        <span className="text-sm text-gray-900">{value || '-'}</span>
        <button
          onClick={() => startEdit(txn.id, field, value)}
          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-blue-600 transition-opacity"
          title="Edit"
        >
          <Edit2 className="h-3 w-3" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-white rounded-lg shadow p-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Review & Edit Transactions</h2>
          <p className="text-sm text-gray-600 mt-1">
            Verify all details before importing. Click any field to edit.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-600">
            {selectedTxns.size} of {transactions.length} selected
          </span>
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            disabled={saving}
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={selectedTxns.size === 0 || saving}
            className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : `Confirm & Import ${selectedTxns.size} Transactions`}</span>
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left w-10">
                  <input
                    type="checkbox"
                    checked={selectedTxns.size === transactions.filter(t => !dismissedTxns.has(t.id)).length}
                    onChange={(e) => {
                      const activeTxns = transactions.filter(t => !dismissedTxns.has(t.id));
                      if (e.target.checked) {
                        setSelectedTxns(new Set(activeTxns.map(t => t.id)));
                      } else {
                        setSelectedTxns(new Set());
                      }
                    }}
                    className="rounded border-gray-300"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>Date</span>
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  <div className="flex items-center space-x-1">
                    <Building2 className="h-3 w-3" />
                    <span>Merchant / Company</span>
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Description / Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  <div className="flex items-center space-x-1">
                    <MapPin className="h-3 w-3" />
                    <span>Location</span>
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  <div className="flex items-center space-x-1">
                    <DollarSign className="h-3 w-3" />
                    <span>Amount</span>
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Type / Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Card / Account
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  <div className="flex items-center space-x-1">
                    <FileText className="h-3 w-3" />
                    <span>Document</span>
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Quality
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-10">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.map((txn) => {
                const isDismissed = dismissedTxns.has(txn.id);
                
                return (
                  <tr
                    key={txn.id}
                    className={`hover:bg-gray-50 transition-opacity ${
                      isDismissed
                        ? 'opacity-40 bg-gray-100'
                        : selectedTxns.has(txn.id)
                        ? 'bg-blue-50'
                        : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={selectedTxns.has(txn.id)}
                        onChange={() => toggleSelection(txn.id)}
                        disabled={isDismissed}
                        className="rounded border-gray-300 disabled:opacity-50"
                      />
                    </td>

                  {/* Date (Military Format: YYYY-MM-DD) */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    {renderEditableCell(txn, 'date', txn.date, 'date')}
                    {txn.pending && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                        Pending
                      </span>
                    )}
                  </td>

                    {/* Merchant / Company */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="font-medium">
                          {renderEditableCell(txn, 'merchantName', txn.merchantName || txn.merchant, 'text', undefined, 'Merchant name')}
                        </div>
                        {txn.location.storeNumber && (
                          <div className="text-xs text-gray-500">
                            Store #{renderEditableCell(txn, 'location.storeNumber', txn.location.storeNumber, 'text', undefined, 'Store #')}
                          </div>
                        )}
                        {txn.paymentChannel && (
                          <div className="text-xs text-gray-500 capitalize">{txn.paymentChannel}</div>
                        )}
                      </div>
                    </td>

                    {/* Description / Details */}
                    <td className="px-6 py-4 max-w-md">
                      <div className="space-y-1">
                        {renderEditableCell(txn, 'description', txn.description, 'text', undefined, 'Transaction description')}
                        {txn.rawText && txn.rawText !== txn.description && (
                          <details className="text-xs text-gray-500">
                            <summary className="cursor-pointer hover:text-gray-700">Raw text</summary>
                            <pre className="mt-1 p-2 bg-gray-50 rounded text-xs overflow-x-auto">{txn.rawText}</pre>
                          </details>
                        )}
                      </div>
                    </td>

                    {/* Location */}
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-sm">
                        {txn.location.address && (
                          <div className="text-xs">
                            {renderEditableCell(txn, 'location.address', txn.location.address, 'text', undefined, 'Street address')}
                          </div>
                        )}
                        <div className="flex items-center space-x-2">
                          {txn.location.city && renderEditableCell(txn, 'location.city', txn.location.city, 'text', undefined, 'City')}
                          {txn.location.region && (
                            <span className="text-gray-500">
                              {renderEditableCell(txn, 'location.region', txn.location.region, 'text', undefined, 'State')}
                            </span>
                          )}
                        </div>
                        {txn.location.postalCode && (
                          <div className="text-xs">
                            ZIP: {renderEditableCell(txn, 'location.postalCode', txn.location.postalCode, 'text', undefined, '12345')}
                          </div>
                        )}
                        {txn.location.lat && txn.location.lon && (
                          <a
                            href={`https://www.google.com/maps?q=${txn.location.lat},${txn.location.lon}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                          >
                            <MapPin className="h-3 w-3" />
                            <span>{txn.location.lat.toFixed(4)}, {txn.location.lon.toFixed(4)}</span>
                          </a>
                        )}
                      </div>
                    </td>

                  {/* Amount */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      <span className={`text-sm font-medium ${
                        txn.amount < 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {txn.amount < 0 ? '-' : '+'}{formatCurrency(Math.abs(txn.amount))}
                      </span>
                      <button
                        onClick={() => startEdit(txn.id, 'amount', Math.abs(txn.amount))}
                        className="opacity-0 hover:opacity-100 p-1 text-gray-400 hover:text-blue-600"
                        title="Edit amount"
                      >
                        <Edit2 className="h-3 w-3" />
                      </button>
                    </div>
                    {txn.balance !== undefined && (
                      <div className="text-xs text-gray-500 mt-1">
                        Balance: {formatCurrency(txn.balance)}
                      </div>
                    )}
                  </td>

                    {/* Type / Category */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {txn.transactionType?.replace('_', ' ')}
                        </span>
                        {txn.category && txn.category.length > 0 && (
                          <div className="text-xs text-gray-600">{txn.category.join(' > ')}</div>
                        )}
                      </div>
                    </td>

                    {/* Card / Account */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {renderEditableCell(
                          txn,
                          'accountId',
                          txn.accountName || `••••${txn.accountMask || txn.cardLast4}`,
                          'select',
                          accounts.map(acc => ({
                            value: acc.id,
                            label: `${acc.name} ••••${acc.mask}`,
                          })),
                          'Select account'
                        )}
                        {txn.cardNetwork && (
                          <div className="text-xs text-gray-500">
                            {txn.cardNetwork} {txn.cardLast4 && `••••${txn.cardLast4}`}
                          </div>
                        )}
                        {txn.interestRate !== undefined && txn.interestRate > 0 && (
                          <div className="text-xs text-orange-600 font-medium">
                            APR: {renderEditableCell(txn, 'interestRate', `${txn.interestRate}%`, 'text', undefined, '17.90%')}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Document */}
                    <td className="px-6 py-4">
                      {renderEditableCell(
                        txn,
                        'documentId',
                        txn.documentName || 'None',
                        'select',
                        documents.map(doc => ({
                          value: doc.id,
                          label: doc.name,
                        })),
                        'Link to document'
                      )}
                    </td>

                    {/* Quality Indicator */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="space-y-1">
                        {txn.confidence !== undefined && (
                          <div className="flex items-center space-x-1">
                            {txn.confidence >= 90 ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : txn.confidence >= 70 ? (
                              <AlertCircle className="h-4 w-4 text-yellow-600" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-red-600" />
                            )}
                            <span className="text-xs text-gray-600">{txn.confidence}%</span>
                          </div>
                        )}
                        {txn.parseMethod && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            txn.parseMethod === 'deterministic'
                              ? 'bg-green-100 text-green-800'
                              : txn.parseMethod === 'heuristic'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {txn.parseMethod}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Dismiss Action */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {isDismissed ? (
                        <button
                          onClick={() => undoDismiss(txn.id)}
                          className="p-2 text-green-600 hover:text-green-800 hover:bg-green-50 rounded transition-colors"
                          title="Undo dismiss"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => dismissTransaction(txn.id)}
                          className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors"
                          title="Dismiss transaction"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Import Summary</h3>
        <div className="grid grid-cols-5 gap-4">
          <div>
            <p className="text-sm text-gray-500">Total Selected</p>
            <p className="text-2xl font-bold text-gray-900">{selectedTxns.size}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Dismissed</p>
            <p className="text-2xl font-bold text-gray-400">{dismissedTxns.size}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Debits</p>
            <p className="text-2xl font-bold text-red-600">
              {transactions.filter(t => selectedTxns.has(t.id) && !dismissedTxns.has(t.id) && t.amount < 0).length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Credits</p>
            <p className="text-2xl font-bold text-green-600">
              {transactions.filter(t => selectedTxns.has(t.id) && !dismissedTxns.has(t.id) && t.amount > 0).length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Net Amount</p>
            <p className={`text-2xl font-bold ${
              transactions.filter(t => selectedTxns.has(t.id) && !dismissedTxns.has(t.id)).reduce((sum, t) => sum - t.amount, 0) >= 0
                ? 'text-green-600'
                : 'text-red-600'
            }`}>
              {formatCurrency(
                transactions.filter(t => selectedTxns.has(t.id) && !dismissedTxns.has(t.id)).reduce((sum, t) => sum - t.amount, 0)
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
