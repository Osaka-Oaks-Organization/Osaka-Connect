import { useState } from 'react';
import { Edit2, Check, X, MapPin, Building2, Calendar, DollarSign, FileText, Save } from 'lucide-react';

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
  const [saving, setSaving] = useState(false);
  const [selectedTxns, setSelectedTxns] = useState<Set<string>>(
    new Set(transactions.map(t => t.id))
  );

  const startEdit = (txnId: string, field: string, currentValue: any) => {
    setEditingId(txnId);
    setEditingField(field);
    setEditValue(String(currentValue || ''));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingField(null);
    setEditValue('');
  };

  const saveEdit = (txnId: string, field: string) => {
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

        return {
          ...txn,
          [field]: editValue,
        };
      })
    );
    cancelEdit();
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
    selectOptions?: Array<{ value: string; label: string }>
  ) => {
    const isEditing = editingId === txn.id && editingField === field;

    if (isEditing) {
      return (
        <div className="flex items-center space-x-2">
          {type === 'select' ? (
            <select
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="text-sm border border-blue-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              onChange={(e) => setEditValue(e.target.value)}
              className="text-sm border border-blue-300 rounded px-2 py-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedTxns.size === transactions.length}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedTxns(new Set(transactions.map(t => t.id)));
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
                    <span>Merchant</span>
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Description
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
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Account
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  <div className="flex items-center space-x-1">
                    <FileText className="h-3 w-3" />
                    <span>Document</span>
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.map((txn) => (
                <tr
                  key={txn.id}
                  className={`hover:bg-gray-50 ${selectedTxns.has(txn.id) ? 'bg-blue-50' : ''}`}
                >
                  {/* Checkbox */}
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedTxns.has(txn.id)}
                      onChange={() => toggleSelection(txn.id)}
                      className="rounded border-gray-300"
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

                  {/* Merchant */}
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      {renderEditableCell(txn, 'merchantName', txn.merchantName || txn.merchant)}
                      {txn.location.storeNumber && (
                        <div className="text-xs text-gray-500">Store #{txn.location.storeNumber}</div>
                      )}
                    </div>
                  </td>

                  {/* Description */}
                  <td className="px-6 py-4">
                    {renderEditableCell(txn, 'description', txn.description)}
                  </td>

                  {/* Location */}
                  <td className="px-6 py-4">
                    <div className="space-y-1 text-sm">
                      {txn.location.city && (
                        <div className="flex items-center space-x-2">
                          {renderEditableCell(txn, 'location.city', txn.location.city)}
                          {txn.location.region && (
                            <span className="text-gray-500">{txn.location.region}</span>
                          )}
                        </div>
                      )}
                      {txn.location.address && (
                        <div className="text-xs text-gray-500">{txn.location.address}</div>
                      )}
                      {txn.location.lat && txn.location.lon && (
                        <div className="text-xs text-gray-400">
                          📍 {txn.location.lat.toFixed(4)}, {txn.location.lon.toFixed(4)}
                        </div>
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

                  {/* Type */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      {txn.transactionType?.replace('_', ' ')}
                    </span>
                    {txn.category && txn.category.length > 0 && (
                      <div className="text-xs text-gray-500 mt-1">{txn.category[0]}</div>
                    )}
                  </td>

                  {/* Account */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    {renderEditableCell(
                      txn,
                      'accountId',
                      txn.accountName || `••••${txn.accountMask}`,
                      'select',
                      accounts.map(acc => ({
                        value: acc.id,
                        label: `${acc.name} ••••${acc.mask}`,
                      }))
                    )}
                  </td>

                  {/* Document */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    {renderEditableCell(
                      txn,
                      'documentId',
                      txn.documentName || 'None',
                      'select',
                      documents.map(doc => ({
                        value: doc.id,
                        label: doc.name,
                      }))
                    )}
                  </td>

                  {/* Notes */}
                  <td className="px-6 py-4">
                    {renderEditableCell(txn, 'notes', txn.notes || '')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Import Summary</h3>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-500">Total Selected</p>
            <p className="text-2xl font-bold text-gray-900">{selectedTxns.size}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Debits</p>
            <p className="text-2xl font-bold text-red-600">
              {transactions.filter(t => selectedTxns.has(t.id) && t.amount < 0).length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Credits</p>
            <p className="text-2xl font-bold text-green-600">
              {transactions.filter(t => selectedTxns.has(t.id) && t.amount > 0).length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Net Amount</p>
            <p className={`text-2xl font-bold ${
              transactions.filter(t => selectedTxns.has(t.id)).reduce((sum, t) => sum - t.amount, 0) >= 0
                ? 'text-green-600'
                : 'text-red-600'
            }`}>
              {formatCurrency(
                transactions.filter(t => selectedTxns.has(t.id)).reduce((sum, t) => sum - t.amount, 0)
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
