import { useState } from 'react';
<parameter name="CodeContent">import { AlertCircle, FileText, Download, Mail } from 'lucide-react';
import { CreditDisputeWorkflow } from '../CreditDisputeWorkflow';

interface CreditDisputeLetterTabProps {
  creditReport: any;
}

export function CreditDisputeLetterTab({ creditReport }: CreditDisputeLetterTabProps) {
  const [selectedFinding, setSelectedFinding] = useState<any>(null);
  const [consumerInfo, setConsumerInfo] = useState({
    name: '',
    address: '',
    city_state_zip: ''
  });
  const [bureau, setBureau] = useState<'experian' | 'equifax' | 'transunion'>('experian');
  const [attestation, setAttestation] = useState(false);
  const [generatedLetter, setGeneratedLetter] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  if (!creditReport) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-600">Upload a credit report to generate dispute letters</p>
      </div>
    );
  }

  const findings = creditReport.findings || [];
  const eligibleFindings = findings.filter((f: any) => f.letter_eligible);

  const handleGenerateLetter = async () => {
    if (!selectedFinding || !attestation) {
      alert('Please select a finding and attest to the accuracy of information');
      return;
    }

    if (!consumerInfo.name || !consumerInfo.address || !consumerInfo.city_state_zip) {
      alert('Please fill in all consumer information fields');
      return;
    }

    setGenerating(true);
    try {
      const tradeline = creditReport.tradelines?.find(
        (t: any) => t.id === selectedFinding.tradeline_id
      );

      const response = await fetch('/api/credit/dispute-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consumer_name: consumerInfo.name,
          consumer_address: consumerInfo.address,
          consumer_city_state_zip: consumerInfo.city_state_zip,
          bureau,
          attestation: true,
          items: [
            {
              creditor: tradeline?.creditorName || 'Unknown',
              account_mask: tradeline?.accountNumberMasked || '****',
              field_disputed: 'Account information',
              reported_value: selectedFinding.computed.dofd || selectedFinding.computed.period_ends || 'See report',
              factual_basis: `Based on my review of my records, I believe the information reported is inaccurate. ${selectedFinding.headline}`,
              computed_note: selectedFinding.headline,
              citations: selectedFinding.authority_ids.map((aid: string) => {
                // Map authority IDs to readable citations
                if (aid === 'usc-15-1681c-a-4') return '15 U.S.C. § 1681c(a)(4)';
                if (aid === 'usc-15-1681c-c-1') return '15 U.S.C. § 1681c(c)(1)';
                if (aid === 'usc-15-1681e-b') return '15 U.S.C. § 1681e(b)';
                if (aid === 'usc-15-1681i-a-1-A') return '15 U.S.C. § 1681i(a)(1)(A)';
                if (aid === 'usc-15-1681s2-b') return '15 U.S.C. § 1681s-2(b)';
                if (aid === 'cfr-12-1022-43') return '12 C.F.R. § 1022.43';
                return aid;
              }),
              evidence: selectedFinding.evidence_needed || []
            }
          ],
          enclosures: [
            'Copy of credit report with disputed items circled',
            ...selectedFinding.evidence_needed
          ]
        })
      });

      const data = await response.json();

      if (data.success) {
        setGeneratedLetter(data.dispute.letterText);
      } else {
        alert(data.error || 'Failed to generate letter');
      }
    } catch (error) {
      console.error('Letter generation error:', error);
      alert('Failed to generate dispute letter');
    } finally {
      setGenerating(false);
    }
  };

  if (generatedLetter) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">Generated Dispute Letter</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setGeneratedLetter(null)}
                className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
              >
                ← Back
              </button>
              <button
                onClick={() => {
                  const blob = new Blob([generatedLetter], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `dispute-letter-${bureau}-${Date.now()}.txt`;
                  a.click();
                }}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download
              </button>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-6 font-mono text-sm whitespace-pre-wrap mb-6">
            {generatedLetter}
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-semibold mb-2">Next Steps</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Print this letter on plain paper</li>
                  <li>Sign the letter by hand above your printed name</li>
                  <li>Make 2 copies for your records</li>
                  <li>Gather all supporting documents listed as enclosures</li>
                  <li>Mail via USPS Certified Mail with Return Receipt Requested</li>
                  <li>Keep the tracking number and green receipt card</li>
                  <li>Bureau must respond within 30 days of receipt</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Legal Engine Findings */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold mb-4">FCRA Findings</h3>
        
        {eligibleFindings.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p>No letter-eligible findings detected</p>
            <p className="text-sm mt-2">
              Upload a credit report with potential inaccuracies to generate dispute letters
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {eligibleFindings.map((finding: any) => (
              <label
                key={finding.rule_code}
                className={`flex items-start gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                  selectedFinding?.rule_code === finding.rule_code
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="finding"
                  checked={selectedFinding?.rule_code === finding.rule_code}
                  onChange={() => setSelectedFinding(finding)}
                  className="mt-1 h-4 w-4 text-blue-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold text-sm">{finding.rule_code}</span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        finding.severity === 'actionable'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {finding.severity}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-2">{finding.headline}</p>
                  {finding.authority_ids.length > 0 && (
                    <div className="text-xs text-gray-600">
                      <strong>Citations:</strong> {finding.authority_ids.join(', ')}
                    </div>
                  )}
                  {finding.missing_facts.length > 0 && (
                    <div className="mt-2 text-xs text-orange-600">
                      ⚠️ Missing assertions - complete before letter generation
                    </div>
                  )}
                </div>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Consumer Information */}
      {selectedFinding && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Your Information</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={consumerInfo.name}
                onChange={e => setConsumerInfo({ ...consumerInfo, name: e.target.value })}
                placeholder="John Doe"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bureau
              </label>
              <select
                value={bureau}
                onChange={e => setBureau(e.target.value as any)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="experian">Experian</option>
                <option value="equifax">Equifax</option>
                <option value="transunion">TransUnion</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Street Address
              </label>
              <input
                type="text"
                value={consumerInfo.address}
                onChange={e => setConsumerInfo({ ...consumerInfo, address: e.target.value })}
                placeholder="123 Main Street"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                City, State, ZIP
              </label>
              <input
                type="text"
                value={consumerInfo.city_state_zip}
                onChange={e => setConsumerInfo({ ...consumerInfo, city_state_zip: e.target.value })}
                placeholder="Austin, TX 78701"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Attestation */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={attestation}
                onChange={e => setAttestation(e.target.checked)}
                className="mt-1 h-4 w-4 text-red-600 focus:ring-red-500 border-red-300 rounded"
              />
              <div className="text-sm text-red-900">
                <p className="font-semibold mb-1">Required Attestation</p>
                <p>
                  I attest that the information I am providing is accurate to the best of my knowledge. 
                  I understand that knowingly making false statements about my credit standing is illegal 
                  under 15 U.S.C. § 1679b (Credit Repair Organizations Act).
                </p>
              </div>
            </label>
          </div>

          <button
            onClick={handleGenerateLetter}
            disabled={!attestation || generating}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {generating ? (
              'Generating...'
            ) : (
              <>
                <Mail className="h-5 w-5" />
                Generate Dispute Letter
              </>
            )}
          </button>
        </div>
      )}

      {/* Warnings */}
      <div className="bg-white rounded-lg shadow p-6">
        <h4 className="font-semibold mb-3 text-red-900">⚠️ Important Warnings</h4>
        <ul className="space-y-2 text-sm text-gray-700">
          <li className="flex items-start gap-2">
            <span className="text-red-600 font-bold">•</span>
            <span>
              <strong>DO NOT</strong> make false statements or provide inaccurate information
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-red-600 font-bold">•</span>
            <span>
              <strong>DO NOT</strong> use phrases like "violated", "must delete", or other legal conclusions
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-red-600 font-bold">•</span>
            <span>
              Keep all receipts, tracking numbers, and certified mail cards
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-red-600 font-bold">•</span>
            <span>
              Document all communications with bureaus
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-red-600 font-bold">•</span>
            <span>
              If disputing with furnisher, do so in parallel with bureau dispute
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
