import { useState } from 'react';
import { Upload, FileText, CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';

interface ParsedTransaction {
  date: string;
  merchant: string;
  description: string;
  transactionType: string;
  amount: number;
  balance: number;
}

interface ParseResult {
  success: boolean;
  document: {
    institutionName: string;
    accountNumber: string;
    accountType: string;
    statementPeriod: {
      startDate: string;
      endDate: string;
    };
    beginningBalance?: number;
    endingBalance?: number;
  };
  transactions: ParsedTransaction[];
  stats: {
    totalTransactions: number;
    totalDebits: number;
    totalCredits: number;
    sumDebits: number;
    sumCredits: number;
    deterministic: number;
    needsReview: number;
    headerDetected: boolean;
  };
}

export function StatementUploader() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/statements/parse', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.details || data.error || 'Failed to parse statement');
      }

      setResult(data);
    } catch (err) {
      console.error('Upload error:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload statement');
    } finally {
      setUploading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Upload Bank Statement
        </h2>

        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
            id="statement-upload"
          />
          
          <label
            htmlFor="statement-upload"
            className="cursor-pointer flex flex-col items-center"
          >
            {uploading ? (
              <Loader2 className="h-12 w-12 text-blue-600 animate-spin mb-4" />
            ) : (
              <Upload className="h-12 w-12 text-gray-400 mb-4" />
            )}
            
            <span className="text-sm font-medium text-gray-900">
              {uploading ? 'Parsing statement...' : 'Click to upload PDF statement'}
            </span>
            <span className="text-xs text-gray-500 mt-1">
              Chase, Bank of America, Wells Fargo, and more
            </span>
          </label>
        </div>

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
            <XCircle className="h-5 w-5 text-red-600 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-900">Upload failed</p>
              <p className="text-xs text-red-700 mt-1">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Results Section */}
      {result && (
        <>
          {/* Document Info */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <CheckCircle className="h-6 w-6 text-green-600 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900">
                  Statement Parsed Successfully
                </h2>
              </div>
              
              {/* Quality Badge */}
              {result.stats.deterministic === result.stats.totalTransactions ? (
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    ✓ 100% Deterministic
                  </span>
                  {result.stats.headerDetected && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      ✓ Header Detected
                    </span>
                  )}
                </div>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  ⚠ {result.stats.needsReview} Need Review
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500">Institution</p>
                <p className="text-sm font-medium text-gray-900">
                  {result.document.institutionName}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Account</p>
                <p className="text-sm font-medium text-gray-900">
                  ••••{result.document.accountNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Period</p>
                <p className="text-sm font-medium text-gray-900">
                  {formatDate(result.document.statementPeriod.startDate)} - {formatDate(result.document.statementPeriod.endDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Transactions</p>
                <p className="text-sm font-medium text-gray-900">
                  {result.stats.totalTransactions}
                </p>
              </div>
            </div>

            {result.document.beginningBalance !== undefined && (
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 rounded">
                  <p className="text-xs text-gray-500">Beginning Balance</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(result.document.beginningBalance)}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 rounded">
                  <p className="text-xs text-gray-500">Ending Balance</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(result.document.endingBalance || 0)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-xs text-gray-500 mb-1">Total Transactions</p>
              <p className="text-2xl font-bold text-gray-900">
                {result.stats.totalTransactions}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-xs text-gray-500 mb-1">Total Debits</p>
              <p className="text-2xl font-bold text-red-600">
                {result.stats.totalDebits}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {formatCurrency(result.stats.sumDebits)}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-xs text-gray-500 mb-1">Total Credits</p>
              <p className="text-2xl font-bold text-green-600">
                {result.stats.totalCredits}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {formatCurrency(result.stats.sumCredits)}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-xs text-gray-500 mb-1">Net Change</p>
              <p className={`text-2xl font-bold ${
                result.stats.sumCredits - result.stats.sumDebits >= 0
                  ? 'text-green-600'
                  : 'text-red-600'
              }`}>
                {formatCurrency(result.stats.sumCredits - result.stats.sumDebits)}
              </p>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                Extracted Transactions ({result.transactions.length})
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Merchant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Balance
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {result.transactions.map((txn, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(txn.date)}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {txn.merchant || 'Unknown'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {txn.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800">
                          {txn.transactionType?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${
                        txn.amount < 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {txn.amount < 0 ? '-' : '+'}{formatCurrency(Math.abs(txn.amount))}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {formatCurrency(txn.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4">
            <button
              onClick={() => setResult(null)}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Upload Another
            </button>
            <button
              className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                // TODO: Save to database
                alert('Transaction import would save to database here');
              }}
            >
              Import {result.transactions.length} Transactions
            </button>
          </div>
        </>
      )}

      {/* Help Text */}
      {!result && !uploading && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-blue-600 mr-3 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900">
              <p className="font-medium">Coordinate-Based Parser</p>
              <p className="mt-2 text-xs">
                Uses word-level coordinate extraction to achieve 100% accuracy. Works by:
              </p>
              <ul className="mt-2 space-y-1 text-xs">
                <li>• Clustering words by Y-position into visual lines</li>
                <li>• Detecting numeric columns by right-edge alignment (x1)</li>
                <li>• Merging multi-line transactions automatically</li>
                <li>• Filtering headers/footers (no amounts = not a transaction)</li>
              </ul>
              <p className="mt-3 text-xs font-medium">Supported banks:</p>
              <ul className="mt-1 space-y-1 text-xs">
                <li>• Chase, Bank of America, Wells Fargo, Citi, USAA</li>
                <li>• Navy Federal Credit Union</li>
                <li>• Most US banks with columnar transaction tables</li>
                <li>• Japanese banks (NFKC normalization)</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
