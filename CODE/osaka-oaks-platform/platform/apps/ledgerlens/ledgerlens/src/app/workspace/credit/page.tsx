'use client';

import { useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';

export default function CreditWorkspacePage() {
  const { data: session } = useSession({ required: true });
  const [activeTab, setActiveTab] = useState<'overview' | 'accounts' | 'disputes' | 'whatif'>('overview');
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/credit/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        alert('Credit report uploaded successfully!');
        window.location.reload();
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      alert('Failed to upload credit report');
    } finally {
      setUploading(false);
    }
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Credit Health Workspace</h1>
        <p className="mt-2 text-gray-600">
          Upload credit reports, estimate your score, and generate dispute letters
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('accounts')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'accounts'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Accounts
          </button>
          <button
            onClick={() => setActiveTab('whatif')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'whatif'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            What-If Calculator
          </button>
          <button
            onClick={() => setActiveTab('disputes')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'disputes'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Disputes
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'overview' && <OverviewTab onFileUpload={handleFileUpload} uploading={uploading} />}
      {activeTab === 'accounts' && <AccountsTab />}
      {activeTab === 'whatif' && <WhatIfTab />}
      {activeTab === 'disputes' && <DisputesTab />}
    </div>
  );
}

function OverviewTab({ onFileUpload, uploading }: { onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void; uploading: boolean }) {
  return (
    <div className="space-y-6">
      {/* Score Gauge */}
      <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg shadow-lg p-8 text-white">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Credit Health Estimate</h2>
            <p className="text-blue-100 text-sm mt-1">Educational estimate based on FICO weights</p>
          </div>
          <span className="bg-white text-blue-700 px-3 py-1 rounded-full text-sm font-semibold">
            Moderate Confidence
          </span>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8">
          <div className="text-center">
            <div className="text-7xl font-bold mb-2">660-700</div>
            <div className="text-xl mb-4">Good Range</div>
            <div className="bg-white/20 rounded-lg p-4 text-left">
              <div className="text-sm font-semibold mb-2">Score Breakdown:</div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Payment History (35%)</span>
                  <span className="font-semibold">85/100</span>
                </div>
                <div className="flex justify-between">
                  <span>Utilization (30%)</span>
                  <span className="font-semibold">65/100</span>
                </div>
                <div className="flex justify-between">
                  <span>Credit Age (15%)</span>
                  <span className="font-semibold">70/100</span>
                </div>
                <div className="flex justify-between">
                  <span>New Credit (10%)</span>
                  <span className="font-semibold">90/100</span>
                </div>
                <div className="flex justify-between">
                  <span>Credit Mix (10%)</span>
                  <span className="font-semibold">75/100</span>
                </div>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold mb-4 text-lg">Top Recommendations</h3>
            <div className="space-y-3">
              <div className="bg-white/10 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <span className="text-2xl">💳</span>
                  <div>
                    <div className="font-medium">Reduce credit utilization</div>
                    <div className="text-sm text-blue-100">Pay down $2,400 to reach 30% utilization</div>
                  </div>
                </div>
              </div>
              <div className="bg-white/10 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <span className="text-2xl">📅</span>
                  <div>
                    <div className="font-medium">Keep older accounts open</div>
                    <div className="text-sm text-blue-100">Average age: 4.2 years</div>
                  </div>
                </div>
              </div>
              <div className="bg-white/10 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <span className="text-2xl">✅</span>
                  <div>
                    <div className="font-medium">Continue on-time payments</div>
                    <div className="text-sm text-blue-100">No late payments detected</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg p-8 text-center">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Upload Your Credit Report</h3>
          <p className="text-sm text-gray-600 mb-4">
            Get free reports from <a href="https://www.annualcreditreport.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">AnnualCreditReport.com</a> (Equifax, Experian, TransUnion)
          </p>
          <label className="inline-block">
            <input
              type="file"
              accept=".pdf"
              onChange={onFileUpload}
              disabled={uploading}
              className="hidden"
            />
            <span className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 cursor-pointer inline-block">
              {uploading ? 'Uploading...' : 'Choose PDF File'}
            </span>
          </label>
          <p className="text-xs text-gray-500 mt-3">PDF files only • Max 10MB</p>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-yellow-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div className="text-sm">
            <div className="font-semibold text-yellow-900 mb-1">Important Disclaimer</div>
            <div className="text-yellow-800">
              This is an educational credit health estimate, not an official FICO Score or lender score. 
              Actual scores may vary based on scoring model, bureau data, and your complete profile.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AccountsTab() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Credit Accounts</h2>
        <div className="text-center py-12 text-gray-500">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
          <p className="text-lg mb-2">No accounts yet</p>
          <p className="text-sm">Upload a credit report to see your accounts here</p>
        </div>
      </div>
    </div>
  );
}

function WhatIfTab() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-2">What-If Score Calculator</h2>
        <p className="text-gray-600 mb-6">See how different actions could affect your credit score</p>
        
        <div className="space-y-4">
          {/* Scenario 1 */}
          <div className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 cursor-pointer">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">Pay off Capital One credit card</h3>
                <p className="text-sm text-gray-500 mt-1">Current balance: $2,847 | Limit: $5,000</p>
                <div className="mt-3 flex items-center gap-4">
                  <div>
                    <div className="text-xs text-gray-500">Current Score</div>
                    <div className="text-2xl font-bold text-gray-900">680</div>
                  </div>
                  <div className="text-gray-400">→</div>
                  <div>
                    <div className="text-xs text-gray-500">Estimated New Score</div>
                    <div className="text-2xl font-bold text-green-600">715</div>
                  </div>
                  <div className="ml-auto">
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                      +35 points
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Scenario 2 */}
          <div className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 cursor-pointer">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">Reduce Chase card balance to 30%</h3>
                <p className="text-sm text-gray-500 mt-1">Current: $4,200 (84%) | Target: $1,500 (30%)</p>
                <div className="mt-3 flex items-center gap-4">
                  <div>
                    <div className="text-xs text-gray-500">Current Score</div>
                    <div className="text-2xl font-bold text-gray-900">680</div>
                  </div>
                  <div className="text-gray-400">→</div>
                  <div>
                    <div className="text-xs text-gray-500">Estimated New Score</div>
                    <div className="text-2xl font-bold text-green-600">698</div>
                  </div>
                  <div className="ml-auto">
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                      +18 points
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button className="mt-6 w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-gray-600 hover:border-blue-400 hover:text-blue-600">
          + Create Custom Scenario
        </button>
      </div>
    </div>
  );
}

function DisputesTab() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold">Dispute Letters</h2>
            <p className="text-gray-600 text-sm mt-1">Review potential issues and generate dispute letters</p>
          </div>
          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700">
            + New Dispute
          </button>
        </div>

        <div className="space-y-4">
          {/* Example dispute */}
          <div className="border border-yellow-300 bg-yellow-50 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-yellow-200 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-yellow-700" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">Capital One - Incorrect Balance</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Bureau: Experian | Account: ****4821 | Issue: Balance discrepancy
                </p>
                <p className="text-sm text-gray-700 mt-2">
                  Report shows $3,420 but actual balance is $2,847 (verified with statement)
                </p>
                <div className="flex gap-3 mt-4">
                  <button className="text-sm bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                    Generate Letter
                  </button>
                  <button className="text-sm border border-gray-300 px-4 py-2 rounded hover:bg-gray-50">
                    Mark Resolved
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          <div className="text-center py-8 text-gray-500">
            <p className="text-sm">Upload a credit report to identify potential issues</p>
          </div>
        </div>
      </div>

      {/* CFPB Resources */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Consumer Resources</h3>
        <div className="space-y-2 text-sm text-blue-800">
          <a href="https://www.consumerfinance.gov/ask-cfpb/" target="_blank" rel="noopener noreferrer" className="block hover:underline">
            → CFPB: How to dispute credit report errors
          </a>
          <a href="https://consumer.ftc.gov/articles/disputing-errors-credit-reports" target="_blank" rel="noopener noreferrer" className="block hover:underline">
            → FTC: Disputing errors on credit reports
          </a>
          <a href="https://www.annualcreditreport.com" target="_blank" rel="noopener noreferrer" className="block hover:underline">
            → AnnualCreditReport.com: Free weekly reports
          </a>
        </div>
      </div>
    </div>
  );
}
