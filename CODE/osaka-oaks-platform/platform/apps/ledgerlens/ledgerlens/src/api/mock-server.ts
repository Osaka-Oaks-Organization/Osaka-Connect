// Mock backend API for demonstration purposes
// Replace with actual backend implementation

interface Transaction {
  id: string
  date: string
  description: string
  amount: number
  type: 'income' | 'expense'
  category: string
}

interface Stats {
  totalIncome: number
  totalExpenses: number
  balance: number
  transactionCount: number
}

class MockBackend {
  private transactions: Transaction[] = [
    {
      id: '1',
      date: new Date().toISOString(),
      description: 'Salary',
      amount: 5000,
      type: 'income',
      category: 'Employment'
    },
    {
      id: '2',
      date: new Date().toISOString(),
      description: 'Rent Payment',
      amount: 1500,
      type: 'expense',
      category: 'Housing'
    },
    {
      id: '3',
      date: new Date().toISOString(),
      description: 'Groceries',
      amount: 450,
      type: 'expense',
      category: 'Food'
    }
  ]

  getStats(): Stats {
    const totalIncome = this.transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)
    
    const totalExpenses = this.transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    return {
      totalIncome,
      totalExpenses,
      balance: totalIncome - totalExpenses,
      transactionCount: this.transactions.length
    }
  }

  getTransactions(): Transaction[] {
    return this.transactions
  }

  addTransaction(transaction: Omit<Transaction, 'id'>): Transaction {
    const newTransaction: Transaction = {
      ...transaction,
      id: Date.now().toString()
    }
    this.transactions.push(newTransaction)
    return newTransaction
  }

  deleteTransaction(id: string): boolean {
    const index = this.transactions.findIndex(t => t.id === id)
    if (index !== -1) {
      this.transactions.splice(index, 1)
      return true
    }
    return false
  }
}

export const mockBackend = new MockBackend()

// API endpoint handlers
export const apiHandlers = {
  '/api/stats': () => mockBackend.getStats(),
  '/api/transactions': () => mockBackend.getTransactions(),
  '/api/contact': (data: any) => {
    console.log('Contact form submission:', data)
    return { success: true, message: 'Thank you for your message!' }
  }
}
