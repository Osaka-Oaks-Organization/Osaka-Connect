import { useState } from 'react';
import { TrendingUp, DollarSign, Calendar } from 'lucide-react';

interface CreditPayoffImpactTabProps {
  creditReport: any;
}

export function CreditPayoffImpactTab({ creditReport }: CreditPayoffImpactTabProps) {
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [payoffAmount, setPayoffAmount] = useState('');

  if (!creditReport) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-600">Upload a credit report to see payoff impact</p>
      </div>
    );
  }

  const tradelines = creditReport.tradelines || [];
  const revolvingAccounts = tradelines.filter(
    t => t.accountType === 'credit_card' || t.balanceType === 'revolving'
  );

  const calculateImpact = () => {
    if (!selectedAccount || !payoffAmount) return null;

    const account = tradelines.find(t => t.id === selectedAccount);
    if (!account) return null;

    const currentBalance = account.balance || 0;
    const creditLimit = account.creditLimit || currentBalance;
    const payoff = parseFloat(payoffAmount);

    const currentUtil = (currentBalance / creditLimit) * 100;
    const newBalance = Math.max(0, currentBalance - payoff);
    const newUtil = (newBalance / creditLimit) * 100;

    // Estimate score impact based on utilization change
    let scoreImpact = 0;
    if (currentUtil > 75 && newUtil <= 30) {
      scoreImpact = 40;
    } else if (currentUtil > 50 && newUtil <= 30) {
      scoreImpact = 25;
    } else if (currentUtil > 30 && newUtil <= 30) {
      scoreImpact = 15;
    } else {
      scoreImpact = Math.round((currentUtil - newUtil) * 0.5);
    }

    return {
      account,
      currentBalance,
      newBalance,
      currentUtil,
      newUtil,
      scoreImpact: Math.max(0, scoreImpact)
    };
  };

  const impact = calculateImpact();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold mb-2">Payoff Impact Calculator</h3>
        <p className="text-sm text-gray-600">
          See how paying down balances could affect your credit score estimate
        </p>
      </div>

      {/* Calculator */}
      <div className="grid grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold mb-4">Select Account</h4>

          <div className="space-y-3 mb-6">
            {revolvingAccounts.map(account => {
              const utilization = account.creditLimit && account.balance
                ? Math.round((account.balance / account.creditLimit) * 100)
                : 0;

              return (
                <label
                  key={account.id}
                  className={`flex items-center justify-between p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                    selectedAccount === account.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="account"
                      value={account.id}
                      checked={selectedAccount === account.id}
                      onChange={e => setSelectedAccount(e.target.value)}
                      className="h-4 w-4 text-blue-600"
                    />
                    <div>
                      <div className="font-medium text-sm">{account.creditorName}</div>
                      <div className="text-xs text-gray-600">{account.accountNumberMasked}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-sm">
                      ${(account.balance || 0).toLocaleString()}
                    </div>
                    <div
                      className={`text-xs ${
                        utilization > 75
                          ? 'text-red-600'
                          : utilization > 30
                          ? 'text-yellow-600'
                          : 'text-green-600'
                      }`}
                    >
                      {utilization}% utilized
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          {selectedAccount && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Amount
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="number"
                  value={payoffAmount}
                  onChange={e => setPayoffAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <p className="mt-2 text-xs text-gray-600">
                Enter the amount you plan to pay toward this balance
              </p>
            </div>
          )}
        </div>

        {/* Impact Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold mb-4">Estimated Impact</h4>

          {impact ? (
            <div className="space-y-6">
              {/* Score Impact */}
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-6 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Potential Score Gain</span>
                </div>
                <div className="text-4xl font-bold text-blue-600 mb-1">
                  +{impact.scoreImpact}
                </div>
                <div className="text-xs text-blue-800">points (estimated)</div>
              </div>

              {/* Balance Change */}
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b">
                  <span className="text-sm font-medium">Current Balance</span>
                  <span className="text-lg font-semibold">
                    ${impact.currentBalance.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b">
                  <span className="text-sm font-medium">Payment Amount</span>
                  <span className="text-lg font-semibold text-green-600">
                    -${parseFloat(payoffAmount).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-400">
                  <span className="text-sm font-medium">New Balance</span>
                  <span className="text-lg font-bold">
                    ${impact.newBalance.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Utilization Change */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Current Utilization</span>
                  <span
                    className={`font-semibold ${
                      impact.currentUtil > 75
                        ? 'text-red-600'
                        : impact.currentUtil > 30
                        ? 'text-yellow-600'
                        : 'text-green-600'
                    }`}
                  >
                    {impact.currentUtil.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      impact.currentUtil > 75
                        ? 'bg-red-500'
                        : impact.currentUtil > 30
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(100, impact.currentUtil)}%` }}
                  />
                </div>

                <div className="flex justify-between text-sm mt-3">
                  <span className="text-gray-600">New Utilization</span>
                  <span
                    className={`font-semibold ${
                      impact.newUtil > 75
                        ? 'text-red-600'
                        : impact.newUtil > 30
                        ? 'text-yellow-600'
                        : 'text-green-600'
                    }`}
                  >
                    {impact.newUtil.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      impact.newUtil > 75
                        ? 'bg-red-500'
                        : impact.newUtil > 30
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(100, impact.newUtil)}%` }}
                  />
                </div>
              </div>

              {/* Recommendation */}
              <div className="bg-blue-50 rounded-lg p-4 text-sm">
                <p className="font-medium text-blue-900 mb-1">💡 Recommendation</p>
                <p className="text-blue-800">
                  {impact.newUtil <= 30
                    ? 'Excellent! Keeping utilization under 30% typically helps your credit score.'
                    : impact.newUtil <= 50
                    ? 'Good progress! Try to get below 30% for optimal score impact.'
                    : 'Consider paying more to get utilization below 30% for best results.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p>Select an account and enter a payment amount to see the impact</p>
            </div>
          )}
        </div>
      </div>

      {/* Tips */}
      <div className="bg-white rounded-lg shadow p-6">
        <h4 className="font-semibold mb-3">Payoff Strategy Tips</h4>
        <ul className="space-y-2 text-sm text-gray-700">
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>
              <strong>High utilization first:</strong> Pay down accounts above 75% utilization for maximum score impact
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>
              <strong>Keep accounts open:</strong> Closing paid-off accounts reduces your total available credit
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>
              <strong>Target 30% overall:</strong> Aim to keep total utilization (all revolving accounts) under 30%
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>
              <strong>Pay before statement:</strong> Making payments before your statement date can lower reported balances
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
