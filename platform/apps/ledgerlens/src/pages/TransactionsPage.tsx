import { useEffect, useState } from 'react';
import { 
  Search, Filter, Download, TrendingUp, 
  Calendar, MapPin, CreditCard, Tag, 
  RefreshCw, AlertCircle, Building2, DollarSign
} from 'lucide-react';
import { LabelPicker } from '../components/LabelPicker';
import { api } from '../lib/api';
import type { Transaction } from '../types';

interface EnrichedTransaction extends Transaction {
  id: string;
  date: string;
  amount: number;
  merchant: string;
  merchantCategory?: string;
  merchantLocation?: {
    city?: string;
    state?: string;
    country?: string;
  };
  accountName?: string;
  accountType?: string;
  cardLast4?: string;
  cardNetwork?: string;
  labels?: Array<{
    id: string;
    name: string;
    color: string;
  }>;
  isRecurring?: boolean;
  recurringFrequency?: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'annual';
  pending?: boolean;
}

export function TransactionsPage() {
  const [transactions, setTransactions] = useState<EnrichedTransaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<EnrichedTransaction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showRecurringOnly, setShowRecurringOnly] = useState(false);
  
  // Insights
  const [insights, setInsights] = useState({
    totalSpending: 0,
    totalIncome: 0,
    recurringExpenses: 0,
    topMerchant: '',
    topCategory: ''
  });

  useEffect(() => {
    fetchTransactions();
  }, []);

  useEffect(() => {
    filterTransactions();
  }, [searchQuery, selectedAccount, selectedCategory, showRecurringOnly, transactions]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual enriched API call
      const data = await api.transactions();
      
      // Mock enrichment for demonstration
      const enriched: EnrichedTransaction[] = data.map((txn: any) => ({
        ...txn,
        id: txn.id || Math.random().toString(36),
        merchantLocation: {
          city: 'Georgetown',
          state: 'TX',
          country: 'US'
        },
        accountName: 'Chase Freedom Unlimited',
        accountType: 'credit',
        cardLast4: '4321',
        cardNetwork: 'Visa',
        labels: [],
        isRecurring: Math.random() > 0.7,
        recurringFrequency: 'monthly'
      }));
      
      setTransactions(enriched);
      calculateInsights(enriched);
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterTransactions = () => {
    let filtered = [...transactions];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(txn =>
        txn.merchant?.toLowerCase().includes(query) ||
        txn.merchantCategory?.toLowerCase().includes(query) ||
        txn.accountName?.toLowerCase().includes(query)
      );
    }

    // Account filter
    if (selectedAccount !== 'all') {
      filtered = filtered.filter(txn => txn.accountName === selectedAccount);
    }

    // Category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(txn => txn.merchantCategory === selectedCategory);
    }

    // Recurring filter
    if (showRecurringOnly) {
      filtered = filtered.filter(txn => txn.isRecurring);
    }

    setFilteredTransactions(filtered);
  };

  const calculateInsights = (txns: EnrichedTransaction[]) => {
    const spending = txns
      .filter(t => t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    
    const income = txns
      .filter(t => t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);
    
    const recurring = txns
      .filter(t => t.isRecurring && t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    setInsights({
      totalSpending: spending,
      totalIncome: income,
      recurringExpenses: recurring,
      topMerchant: txns[0]?.merchant || 'None',
      topCategory: txns[0]?.merchantCategory || 'None'
    });
  };

  const formatCurrency = (amount: number) => {
    const abs = Math.abs(amount);
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(abs);
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const uniqueAccounts = Array.from(new Set(transactions.map(t => t.accountName).filter(Boolean)));
  const uniqueCategories = Array.from(new Set(transactions.map(t => t.merchantCategory).filter(Boolean)));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="mt-2 text-gray-600">
            Track spending, income, and patterns across all accounts
          </p>
        </div>

        {/* Insights Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Spending</p>
                <p className="text-2xl font-bold text-red-600 mt-1">
                  ${formatCurrency(insights.totalSpending)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-red-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Income</p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  ${formatCurrency(insights.totalIncome)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Recurring</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">
                  ${formatCurrency(insights.recurringExpenses)}
                </p>
              </div>
              <RefreshCw className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Transactions</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {filteredTransactions.length}
                </p>
              </div>
              <Building2 className="h-8 w-8 text-gray-600" />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow mb-6 p-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            
            {/* Search */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search merchant, category, account..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Account Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Account
              </label>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Accounts</option>
                {uniqueAccounts.map(account => (
                  <option key={account} value={account}>{account}</option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                {uniqueCategories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {/* Recurring Filter */}
            <div className="flex items-end">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showRecurringOnly}
                  onChange={(e) => setShowRecurringOnly(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">
                  Recurring Only
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No transactions found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your filters or connect a bank account
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Merchant & Location
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Account & Card
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Labels
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTransactions.map((txn) => (
                    <tr key={txn.id} className="hover:bg-gray-50">
                      
                      {/* Date */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {formatDate(txn.date)}
                            </div>
                            {txn.pending && (
                              <span className="text-xs text-orange-600">Pending</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Merchant & Location */}
                      <td className="px-6 py-4">
                        <div>
                          <div className="flex items-center">
                            <Building2 className="h-4 w-4 text-gray-400 mr-2" />
                            <div className="text-sm font-medium text-gray-900">
                              {txn.merchant}
                            </div>
                            {txn.isRecurring && (
                              <RefreshCw className="ml-2 h-4 w-4 text-blue-600" />
                            )}
                          </div>
                          {txn.merchantLocation && (
                            <div className="flex items-center mt-1">
                              <MapPin className="h-3 w-3 text-gray-400 mr-1" />
                              <span className="text-xs text-gray-500">
                                {txn.merchantLocation.city}, {txn.merchantLocation.state}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Account & Card */}
                      <td className="px-6 py-4">
                        <div>
                          <div className="flex items-center">
                            <CreditCard className="h-4 w-4 text-gray-400 mr-2" />
                            <div className="text-sm text-gray-900">
                              {txn.accountName}
                            </div>
                          </div>
                          {txn.cardLast4 && (
                            <div className="text-xs text-gray-500 mt-1">
                              {txn.cardNetwork} ••{txn.cardLast4}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {txn.merchantCategory || 'Uncategorized'}
                        </span>
                      </td>

                      {/* Labels */}
                      <td className="px-6 py-4">
                        <LabelPicker
                          transactionId={txn.id}
                          selectedLabels={txn.labels || []}
                          onLabelsChange={(labels) => {
                            // Update transaction labels
                            setTransactions(prev =>
                              prev.map(t =>
                                t.id === txn.id ? { ...t, labels } : t
                              )
                            );
                          }}
                          allowCreate={true}
                          className="inline-block"
                        />
                      </td>

                      {/* Amount */}
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className={`text-sm font-semibold ${
                          txn.amount > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {txn.amount > 0 ? '+' : '-'}${formatCurrency(txn.amount)}
                        </div>
                        {txn.isRecurring && (
                          <div className="text-xs text-gray-500 mt-1">
                            {txn.recurringFrequency}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex justify-between">
          <button
            onClick={fetchTransactions}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </button>

          <button
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
