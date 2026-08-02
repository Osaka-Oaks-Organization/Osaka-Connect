'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import {
  FileText,
  Upload,
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  Calendar,
  Building2,
  Receipt
} from 'lucide-react';

export default function TaxWorkspacePage() {
  const { data: session, status } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/api/auth/signin?callbackUrl=/workspace/tax');
    }
  });

  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'reconciliation'>('overview');
  const [uploadingFiles, setUploadingFiles] = useState(false);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Tax Documents</h1>
          <p className="mt-2 text-gray-600">
            Upload and process tax documents with self-hosted privacy-first parsing
          </p>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`
                pb-4 px-1 border-b-2 font-medium text-sm
                ${activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`
                pb-4 px-1 border-b-2 font-medium text-sm
                ${activeTab === 'documents'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              Documents
            </button>
            <button
              onClick={() => setActiveTab('reconciliation')}
              className={`
                pb-4 px-1 border-b-2 font-medium text-sm
                ${activeTab === 'reconciliation'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              Reconciliation
            </button>
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Tax Year Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <FileText className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Documents</p>
                    <p className="text-2xl font-bold text-gray-900">0</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Processed</p>
                    <p className="text-2xl font-bold text-gray-900">0</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <AlertCircle className="h-8 w-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Needs Review</p>
                    <p className="text-2xl font-bold text-gray-900">0</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Upload Zone */}
            <div className="bg-white rounded-lg shadow p-8">
              <div className="text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-lg font-medium text-gray-900">
                  Upload Tax Documents
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  W-2s, 1099s, receipts, invoices, and other tax-related documents
                </p>
                <div className="mt-6">
                  <label className="cursor-pointer inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700">
                    <Upload className="mr-2 h-5 w-5" />
                    Choose Files
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="sr-only"
                      onChange={(e) => {
                        if (e.target.files) {
                          // Handle file upload
                          console.log('Files selected:', e.target.files);
                        }
                      }}
                    />
                  </label>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Supported: PDF, PNG, JPG (max 10MB per file)
                </p>
              </div>
            </div>

            {/* Processing Pipeline Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="text-lg font-medium text-blue-900 mb-4">
                Privacy-First Document Processing
              </h3>
              <div className="space-y-3 text-sm text-blue-800">
                <div className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span>All processing happens on your self-hosted infrastructure</span>
                </div>
                <div className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span>Malware scanning before processing (ClamAV)</span>
                </div>
                <div className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span>Native PDF extraction + PaddleOCR fallback (no cloud OCR)</span>
                </div>
                <div className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span>Automatic form detection (W-2, 1099, receipts)</span>
                </div>
                <div className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" />
                  <span>Evidence matching with bank transactions</span>
                </div>
              </div>
            </div>

            {/* Supported Forms */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Supported Tax Forms
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { name: 'W-2', icon: Building2, priority: 1 },
                  { name: '1099-NEC', icon: Receipt, priority: 2 },
                  { name: '1099-INT', icon: DollarSign, priority: 3 },
                  { name: '1099-DIV', icon: DollarSign, priority: 4 },
                  { name: 'Form 1040', icon: FileText, priority: 5 },
                  { name: 'Schedule C', icon: Building2, priority: 6 },
                  { name: 'Receipts', icon: Receipt, priority: 7 },
                  { name: 'Invoices', icon: FileText, priority: 8 }
                ].map((form) => (
                  <div
                    key={form.name}
                    className="flex items-center p-3 border border-gray-200 rounded-lg hover:border-blue-300"
                  >
                    <form.icon className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-gray-700">
                      {form.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 text-center text-gray-500">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2">No documents uploaded yet</p>
                <p className="text-sm">Upload your first tax document to get started</p>
              </div>
            </div>
          </div>
        )}

        {/* Reconciliation Tab */}
        {activeTab === 'reconciliation' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Tax Reconciliation Rules
                </h3>
                <div className="space-y-3">
                  <div className="flex items-start p-4 bg-gray-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">W-2 Wage Reconciliation</p>
                      <p className="text-sm text-gray-600">
                        W-2 total wages must match Form 1040 Line 1
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start p-4 bg-gray-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">1099 Income Verification</p>
                      <p className="text-sm text-gray-600">
                        1099 totals cross-checked with Schedule 1, B, and D
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start p-4 bg-gray-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">Withholding Totals</p>
                      <p className="text-sm text-gray-600">
                        Sum of all withholding matches Form 1040 Line 25
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start p-4 bg-gray-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">Schedule C Validation</p>
                      <p className="text-sm text-gray-600">
                        Business revenue minus expenses equals net profit
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
