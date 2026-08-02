import { useState, useEffect } from 'react'
import { DollarSign, TrendingUp, TrendingDown, Activity } from 'lucide-react'

interface Stats {
  totalIncome: number
  totalExpenses: number
  balance: number
  transactionCount: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    transactionCount: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
      setStats({
        totalIncome: 5420.50,
        totalExpenses: 3210.25,
        balance: 2210.25,
        transactionCount: 42
      })
    } finally {
      setLoading(false)
    }
  }

  const cards = [
    {
      title: 'Total Income',
      value: `$${stats.totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: <TrendingUp className="h-6 w-6 text-green-500" />,
      trend: '+12.5%'
    },
    {
      title: 'Total Expenses',
      value: `$${stats.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: <TrendingDown className="h-6 w-6 text-red-500" />,
      trend: '-4.3%'
    },
    {
      title: 'Balance',
      value: `$${stats.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: <DollarSign className="h-6 w-6 text-primary" />,
      trend: '+8.2%'
    },
    {
      title: 'Transactions',
      value: stats.transactionCount.toString(),
      icon: <Activity className="h-6 w-6 text-primary" />,
      trend: '+3 this week'
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Welcome back! Here's your financial overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, index) => (
          <div key={index} className="p-6 border rounded-lg bg-card hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-muted-foreground">{card.title}</h3>
              {card.icon}
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold">{card.value}</p>
              <p className="text-xs text-muted-foreground">{card.trend}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 border rounded-lg bg-card">
          <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
          <div className="space-y-4">
            {[1, 2, 3].map((_, i) => (
              <div key={i} className="flex items-center justify-between py-3 border-b last:border-0">
                <div>
                  <p className="font-medium">Transaction {i + 1}</p>
                  <p className="text-sm text-muted-foreground">Just now</p>
                </div>
                <p className={`font-semibold ${i % 2 === 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {i % 2 === 0 ? '+' : '-'}$
                  {(Math.random() * 1000).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 border rounded-lg bg-card">
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button className="w-full py-3 px-4 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
              Add Transaction
            </button>
            <a href="/workspace/credit" className="block w-full py-3 px-4 border border-border rounded-lg hover:bg-accent transition-colors text-center">
              Check Credit Health
            </a>
            <button className="w-full py-3 px-4 border border-border rounded-lg hover:bg-accent transition-colors">
              Upload Document
            </button>
            <button className="w-full py-3 px-4 border border-border rounded-lg hover:bg-accent transition-colors">
              View Reports
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
