import { Upload, FileText, AlertCircle } from 'lucide-react';

interface CreditOverviewTabProps {
  creditReport?: any;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  uploading: boolean;
}

export function CreditOverviewTab({ creditReport, onFileUpload, uploading }: CreditOverviewTabProps) {
  if (!creditReport) {
    return (
      <div className="bg-white rounded-lg shadow p-8">
        <div className="text-center">
          <Upload className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-semibold text-gray-900">
            Upload credit report
          </h3>
          <p className="mt-2 text-sm text-gray-600">
            PDF only. Uses native text + OCR fallback, then tradeline parsing.
          </p>
          <div className="mt-6">
            <label className="inline-block">
              <input
                type="file"
                accept=".pdf"
                onChange={onFileUpload}
                disabled={uploading}
                className="hidden"
              />
              <span className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 cursor-pointer disabled:opacity-50">
                {uploading ? 'Uploading...' : 'Choose File'}
              </span>
            </label>
          </div>
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Load demo estimate
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { healthEstimate, summary } = creditReport;

  const getScoreColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'text-green-600';
      case 'very_good': return 'text-blue-600';
      case 'good': return 'text-yellow-600';
      case 'fair': return 'text-orange-600';
      default: return 'text-red-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-lg shadow-lg p-8 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">
              Credit — health estimate & disputes
            </h2>
            <p className="text-slate-300 text-sm">
              Personal · Change entity
            </p>
            <p className="text-slate-400 text-sm mt-2">
              Upload your own credit-report PDF from AnnualCreditReport.com. LedgerLens estimates educational credit health, flags items for factual review, and drafts dispute letters — <strong>not an official FICO or bureau score</strong>.
            </p>
          </div>
          <FileText className="h-8 w-8 text-slate-400" />
        </div>

        <div className="mt-6 flex gap-4 text-sm border-t border-slate-700 pt-4">
          <button className="px-4 py-2 bg-white text-slate-900 rounded font-medium">
            Overview
          </button>
          <button className="px-4 py-2 text-slate-300 hover:text-white">
            Report & review
          </button>
          <button className="px-4 py-2 text-slate-300 hover:text-white">
            Payoff impact
          </button>
          <button className="px-4 py-2 text-slate-300 hover:text-white">
            Dispute letter
          </button>
        </div>
      </div>

      {/* Score Estimate */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-bold mb-4">LedgerLens Credit Health Estimate</h3>
          <div className={`text-5xl font-bold mb-2 ${getScoreColor(healthEstimate.scoreQuality)}`}>
            {healthEstimate.scoreRange.min}–{healthEstimate.scoreRange.max}
          </div>
          <p className="text-sm text-gray-600 mb-4">
            educational range · {healthEstimate.scoreQuality}
          </p>

          <div className="space-y-3 text-sm">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium">Utilization</span>
                <span className="text-gray-600">{Math.round(healthEstimate.factors.utilization.score)}</span>
              </div>
              <p className="text-xs text-gray-600">{healthEstimate.factors.utilization.description}</p>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium">payment history</span>
                <span className="text-gray-600">{Math.round(healthEstimate.factors.paymentHistory.score)}</span>
              </div>
              <p className="text-xs text-gray-600">{healthEstimate.factors.paymentHistory.description}</p>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium">utilization</span>
                <span className="text-gray-600">{Math.round(healthEstimate.factors.utilization.score)}</span>
              </div>
              <p className="text-xs text-gray-600">{healthEstimate.factors.utilization.description}</p>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium">age</span>
                <span className="text-gray-600">{Math.round(healthEstimate.factors.age.score)}</span>
              </div>
              <p className="text-xs text-gray-600">{healthEstimate.factors.age.description}</p>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium">new credit</span>
                <span className="text-gray-600">{Math.round(healthEstimate.factors.newCredit.score)}</span>
              </div>
              <p className="text-xs text-gray-600">{healthEstimate.factors.newCredit.description}</p>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-medium">mix</span>
                <span className="text-gray-600">{Math.round(healthEstimate.factors.mix.score)}</span>
              </div>
              <p className="text-xs text-gray-600">{healthEstimate.factors.mix.description}</p>
            </div>
          </div>

          <div className="mt-6 p-3 bg-gray-50 rounded text-xs text-gray-600">
            {healthEstimate.disclaimer}
          </div>
        </div>

        {/* Import Card */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-bold mb-4">Import credit report</h3>
          <p className="text-sm text-gray-600 mb-4">
            PDF only. Uses native text + OCR fallback, then tradeline parsing.
          </p>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center mb-4">
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".pdf"
                onChange={onFileUpload}
                disabled={uploading}
                className="hidden"
              />
              <FileText className="mx-auto h-10 w-10 text-gray-400 mb-2" />
              <p className="text-sm text-gray-700 font-medium">Choose File</p>
              <p className="text-xs text-gray-500 mt-1">No file chosen</p>
            </label>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Last file:</span>
              <span className="font-medium">{creditReport.filename}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">unknown · 0 accounts</span>
            </div>
            <div className="text-orange-600">
              0 item(s) need factual review · completeness 0%
            </div>
          </div>

          <div className="mt-6">
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Load demo estimate
            </button>
          </div>
        </div>
      </div>

      {/* Findings */}
      {healthEstimate.flags.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Flags & Findings</h3>
          <div className="space-y-2">
            {healthEstimate.flags.map((flag, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 p-3 rounded ${
                  flag.type === 'positive'
                    ? 'bg-green-50 text-green-800'
                    : flag.type === 'negative'
                    ? 'bg-red-50 text-red-800'
                    : 'bg-gray-50 text-gray-800'
                }`}
              >
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-sm">{flag.message}</p>
                  <p className="text-xs opacity-75 mt-1">Impact: {flag.impact}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {healthEstimate.recommendations.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Recommendations</h3>
          <ul className="space-y-2">
            {healthEstimate.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm">
                <span className="text-blue-600 font-bold">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Related */}
      <div className="text-sm text-gray-600">
        Related: Documents · Debt payoff · Bank link
      </div>
    </div>
  );
}
