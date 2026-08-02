import { useState } from 'react';
import { CheckCircle, AlertTriangle, XCircle, Edit2 } from 'lucide-react';

interface CreditReportReviewTabProps {
  creditReport: any;
}

export function CreditReportReviewTab({ creditReport }: CreditReportReviewTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tradelines, setTradelines] = useState(creditReport?.tradelines || []);

  if (!creditReport) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-600">Upload a credit report to review tradelines</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
      case 'current':
        return 'text-green-600 bg-green-50';
      case 'closed':
      case 'paid':
        return 'text-gray-600 bg-gray-50';
      case 'late_30':
      case 'late_60':
        return 'text-yellow-600 bg-yellow-50';
      case 'late_90':
      case 'late_120':
      case 'charge_off':
      case 'collection':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    if (['open', 'current', 'paid'].includes(status)) {
      return <CheckCircle className="h-4 w-4" />;
    } else if (['late_30', 'late_60'].includes(status)) {
      return <AlertTriangle className="h-4 w-4" />;
    } else {
      return <XCircle className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold">Tradelines</h3>
            <p className="text-sm text-gray-600 mt-1">
              {tradelines.length} accounts · {tradelines.filter(t => t.accountStatus === 'open').length} open
            </p>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50">
              Export CSV
            </button>
            <button className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
              Flag for Dispute
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-2xl font-bold text-gray-900">
              {tradelines.filter(t => t.accountStatus === 'open').length}
            </div>
            <div className="text-sm text-gray-600">Open Accounts</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-2xl font-bold text-gray-900">
              ${tradelines.reduce((sum, t) => sum + (t.balance || 0), 0).toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Total Balance</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-2xl font-bold text-gray-900">
              ${tradelines.reduce((sum, t) => sum + (t.creditLimit || 0), 0).toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Total Credit</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-2xl font-bold text-red-600">
              {tradelines.filter(t => ['charge_off', 'collection'].includes(t.accountStatus || '')).length}
            </div>
            <div className="text-sm text-gray-600">Derogatory</div>
          </div>
        </div>

        {/* Tradelines Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Creditor
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Account
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Balance
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Limit
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Util%
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bureau
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {tradelines.map((tradeline) => {
                const utilization = tradeline.creditLimit && tradeline.balance
                  ? Math.round((tradeline.balance / tradeline.creditLimit) * 100)
                  : null;

                return (
                  <tr key={tradeline.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {tradeline.creditorName}
                      </div>
                      {tradeline.openedDate && (
                        <div className="text-xs text-gray-500">
                          Opened {new Date(tradeline.openedDate).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {tradeline.accountNumberMasked}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                      {tradeline.accountType?.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          tradeline.accountStatus || tradeline.paymentStatus || 'unknown'
                        )}`}
                      >
                        {getStatusIcon(tradeline.accountStatus || tradeline.paymentStatus || 'unknown')}
                        {(tradeline.accountStatus || tradeline.paymentStatus || 'unknown').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                      {tradeline.balance ? `$${tradeline.balance.toLocaleString()}` : '—'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                      {tradeline.creditLimit ? `$${tradeline.creditLimit.toLocaleString()}` : '—'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-right">
                      {utilization !== null ? (
                        <span
                          className={
                            utilization > 75
                              ? 'text-red-600 font-semibold'
                              : utilization > 30
                              ? 'text-yellow-600 font-semibold'
                              : 'text-green-600'
                          }
                        >
                          {utilization}%
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600 uppercase">
                      {tradeline.bureau}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm">
                      <button
                        onClick={() => setEditingId(tradeline.id)}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inquiries */}
      {creditReport.inquiries && creditReport.inquiries.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">
            Credit Inquiries ({creditReport.inquiries.length})
          </h3>
          <div className="space-y-2">
            {creditReport.inquiries.map((inquiry, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <div>
                  <div className="font-medium text-sm">{inquiry.companyName}</div>
                  <div className="text-xs text-gray-600">
                    {inquiry.inquiryDate} · {inquiry.inquiryType}
                  </div>
                </div>
                <div className="text-sm text-gray-600 uppercase">{inquiry.bureau}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Public Records */}
      {creditReport.publicRecords && creditReport.publicRecords.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 text-red-600">
            Public Records ({creditReport.publicRecords.length})
          </h3>
          <div className="space-y-2">
            {creditReport.publicRecords.map((record, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-red-50 rounded">
                <div>
                  <div className="font-medium text-sm">{record.type.replace(/_/g, ' ').toUpperCase()}</div>
                  <div className="text-xs text-gray-600">
                    {record.filingDate && `Filed: ${record.filingDate}`}
                    {record.amount && ` · Amount: $${record.amount.toLocaleString()}`}
                  </div>
                </div>
                <div className="text-sm text-gray-600 uppercase">{record.bureau}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
