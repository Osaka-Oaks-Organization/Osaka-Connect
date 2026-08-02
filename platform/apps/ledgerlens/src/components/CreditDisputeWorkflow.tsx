import { useState } from 'react';
import { AlertCircle, CheckCircle, FileText, AlertTriangle } from 'lucide-react';

interface Finding {
  rule_code: string;
  tradeline_id: string;
  headline: string;
  computed: Record<string, any>;
  authority_ids: string[];
  missing_facts: Array<{
    key: string;
    label: string;
    asserted: boolean;
    evidence_prompt?: string;
  }>;
  evidence_needed: string[];
  letter_eligible: boolean;
  severity: 'info' | 'review' | 'actionable';
  explanations?: Array<{
    citation: string;
    heading: string;
    plain?: string;
    when_it_matters?: string;
  }>;
}

interface CreditDisputeWorkflowProps {
  tradelines: any[];
}

export function CreditDisputeWorkflow({ tradelines }: CreditDisputeWorkflowProps) {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(false);
  const [asserted, setAsserted] = useState<Record<string, Record<string, any>>>({});
  const [selectedFindings, setSelectedFindings] = useState<Set<string>>(new Set());

  const analyzeCredit = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/credit/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tradelines, asserted })
      });

      const data = await response.json();
      if (data.success) {
        setFindings(data.findings);
      }
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateAssertion = (tradelineId: string, factKey: string, value: any) => {
    setAsserted(prev => ({
      ...prev,
      [tradelineId]: {
        ...(prev[tradelineId] || {}),
        [factKey]: value
      }
    }));
  };

  const toggleFinding = (ruleCode: string) => {
    setSelectedFindings(prev => {
      const next = new Set(prev);
      if (next.has(ruleCode)) {
        next.delete(ruleCode);
      } else {
        next.add(ruleCode);
      }
      return next;
    });
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'actionable':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'review':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      default:
        return <FileText className="h-5 w-5 text-blue-500" />;
    }
  };

  const actionableFindings = findings.filter(f => f.letter_eligible);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold mb-4">Credit Report Analysis</h2>
        <p className="text-gray-600 mb-4">
          Analyze your credit tradelines against FCRA regulations to identify potential inaccuracies.
        </p>
        <button
          onClick={analyzeCredit}
          disabled={loading || tradelines.length === 0}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Analyzing...' : 'Analyze Credit Report'}
        </button>
      </div>

      {findings.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">Findings</h3>
            <div className="flex gap-4 text-sm">
              <span className="flex items-center gap-1">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                {findings.filter(f => f.severity === 'actionable').length} Actionable
              </span>
              <span className="flex items-center gap-1">
                <AlertCircle className="h-4 w-4 text-yellow-500" />
                {findings.filter(f => f.severity === 'review').length} Review
              </span>
              <span className="flex items-center gap-1">
                <FileText className="h-4 w-4 text-blue-500" />
                {findings.filter(f => f.severity === 'info').length} Info
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {findings.map((finding, idx) => (
              <div
                key={`${finding.rule_code}-${idx}`}
                className="border rounded-lg p-4 hover:bg-gray-50"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    {getSeverityIcon(finding.severity)}
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{finding.rule_code}</h4>
                      <p className="text-gray-700 mb-2">{finding.headline}</p>

                      {finding.missing_facts.length > 0 && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-3">
                          <p className="text-sm font-semibold text-yellow-800 mb-2">
                            Missing Assertions (required for letter):
                          </p>
                          {finding.missing_facts.map(fact => (
                            <div key={fact.key} className="mb-2">
                              <label className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  onChange={e =>
                                    updateAssertion(finding.tradeline_id, fact.key, e.target.checked)
                                  }
                                  className="rounded"
                                />
                                <span className="text-sm">{fact.label}</span>
                              </label>
                              {fact.evidence_prompt && (
                                <p className="text-xs text-gray-600 ml-6 mt-1">
                                  Evidence: {fact.evidence_prompt}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {finding.letter_eligible && (
                        <div className="flex items-center gap-2 text-sm text-green-600 mb-2">
                          <CheckCircle className="h-4 w-4" />
                          Letter eligible
                        </div>
                      )}

                      {finding.explanations && finding.explanations.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {finding.explanations.map((exp, i) => (
                            <div key={i} className="bg-gray-50 rounded p-3 text-sm">
                              <p className="font-semibold text-gray-900">{exp.citation}</p>
                              {exp.plain && <p className="text-gray-700 mt-1">{exp.plain}</p>}
                              {exp.when_it_matters && (
                                <p className="text-gray-600 mt-1 italic">
                                  Why it matters: {exp.when_it_matters}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {finding.letter_eligible && (
                    <label className="flex items-center gap-2 ml-4">
                      <input
                        type="checkbox"
                        checked={selectedFindings.has(finding.rule_code)}
                        onChange={() => toggleFinding(finding.rule_code)}
                        className="rounded"
                      />
                      <span className="text-sm">Include in letter</span>
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>

          {actionableFindings.length > 0 && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-semibold text-blue-900 mb-2">
                {actionableFindings.length} finding(s) eligible for dispute letter
              </p>
              <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm">
                Generate Dispute Letter
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
