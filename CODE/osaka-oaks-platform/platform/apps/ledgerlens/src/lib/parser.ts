/**
 * Modern Parser & Aggregator Utilities
 * Using advanced JavaScript features: async/await, generators, proxies, etc.
 */

// Type definitions
export interface ParsedTransaction {
  id: string;
  date: Date;
  description: string;
  amount: number;
  category: string;
  type: 'income' | 'expense';
  metadata?: Record<string, any>;
}

export interface AggregatedData {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  categoryBreakdown: Map<string, number>;
  monthlyTrends: Map<string, number>;
  topExpenses: ParsedTransaction[];
}

export class DataParser {
  private patterns: Map<string, RegExp>;
  private cache: Map<string, any>;

  constructor() {
    this.patterns = new Map([
      ['date', /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g],
      ['amount', /\$?\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g],
      ['email', /[\w\.-]+@[\w\.-]+\.\w+/g],
      ['phone', /\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g],
    ]);
    this.cache = new Map();
  }

  /**
   * Parse text using advanced regex patterns
   */
  async parseText(text: string): Promise<Map<string, string[]>> {
    const cacheKey = this.hash(text);
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const results = new Map<string, string[]>();

    for (const [key, pattern] of this.patterns) {
      const matches = [...text.matchAll(pattern)].map(m => m[0]);
      if (matches.length > 0) {
        results.set(key, matches);
      }
    }

    this.cache.set(cacheKey, results);
    return results;
  }

  /**
   * Parse CSV data with streaming support
   */
  async *parseCSV(text: string): AsyncGenerator<Record<string, string>> {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length === 0) return;

    const headers = lines[0].split(',').map(h => h.trim());

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const record: Record<string, string> = {};

      headers.forEach((header, index) => {
        record[header] = values[index] || '';
      });

      yield record;
    }
  }

  /**
   * Parse JSON with validation
   */
  parseJSON<T = any>(json: string, schema?: (data: any) => boolean): T | null {
    try {
      const data = JSON.parse(json);
      
      if (schema && !schema(data)) {
        throw new Error('Schema validation failed');
      }

      return data as T;
    } catch (error) {
      console.error('JSON parse error:', error);
      return null;
    }
  }

  /**
   * Extract transactions from text
   */
  extractTransactions(text: string): ParsedTransaction[] {
    const transactions: ParsedTransaction[] = [];
    const lines = text.split('\n');

    for (const line of lines) {
      const dateMatch = line.match(/\d{1,2}\/\d{1,2}\/\d{2,4}/);
      const amountMatch = line.match(/\$?\d{1,3}(?:,\d{3})*(?:\.\d{2})?/);
      
      if (dateMatch && amountMatch) {
        const amount = parseFloat(amountMatch[0].replace(/[$,]/g, ''));
        const type: 'income' | 'expense' = amount >= 0 ? 'income' : 'expense';

        transactions.push({
          id: this.generateId(),
          date: new Date(dateMatch[0]),
          description: line.replace(dateMatch[0], '').replace(amountMatch[0], '').trim(),
          amount: Math.abs(amount),
          category: this.categorize(line),
          type,
        });
      }
    }

    return transactions;
  }

  /**
   * Categorize transaction
   */
  private categorize(text: string): string {
    const lowerText = text.toLowerCase();
    
    const categories: Record<string, string[]> = {
      'Food & Dining': ['restaurant', 'food', 'grocery', 'starbucks', 'uber eats'],
      'Transportation': ['gas', 'fuel', 'uber', 'lyft', 'parking'],
      'Housing': ['rent', 'mortgage', 'insurance', 'utilities'],
      'Entertainment': ['movie', 'netflix', 'spotify', 'game'],
      'Shopping': ['amazon', 'walmart', 'target', 'mall'],
      'Healthcare': ['doctor', 'pharmacy', 'medical', 'cvs'],
      'Income': ['salary', 'paycheck', 'deposit', 'payment received'],
    };

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        return category;
      }
    }

    return 'Other';
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Simple hash function for caching
   */
  private hash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }
}

export class DataAggregator {
  private data: ParsedTransaction[];

  constructor(transactions: ParsedTransaction[] = []) {
    this.data = transactions;
  }

  /**
   * Add transactions
   */
  add(...transactions: ParsedTransaction[]) {
    this.data.push(...transactions);
    return this;
  }

  /**
   * Aggregate all data
   */
  aggregate(): AggregatedData {
    const categoryBreakdown = new Map<string, number>();
    const monthlyTrends = new Map<string, number>();
    let totalIncome = 0;
    let totalExpenses = 0;

    for (const transaction of this.data) {
      // Calculate totals
      if (transaction.type === 'income') {
        totalIncome += transaction.amount;
      } else {
        totalExpenses += transaction.amount;
      }

      // Category breakdown
      const current = categoryBreakdown.get(transaction.category) || 0;
      categoryBreakdown.set(transaction.category, current + transaction.amount);

      // Monthly trends
      const monthKey = this.getMonthKey(transaction.date);
      const monthTotal = monthlyTrends.get(monthKey) || 0;
      monthlyTrends.set(monthKey, monthTotal + transaction.amount);
    }

    return {
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      categoryBreakdown,
      monthlyTrends,
      topExpenses: this.getTopExpenses(10),
    };
  }

  /**
   * Get top expenses
   */
  private getTopExpenses(limit: number = 10): ParsedTransaction[] {
    return this.data
      .filter(t => t.type === 'expense')
      .sort((a, b) => b.amount - a.amount)
      .slice(0, limit);
  }

  /**
   * Group by period
   */
  groupByPeriod(period: 'day' | 'week' | 'month' | 'year'): Map<string, ParsedTransaction[]> {
    const groups = new Map<string, ParsedTransaction[]>();

    for (const transaction of this.data) {
      const key = this.getPeriodKey(transaction.date, period);
      const group = groups.get(key) || [];
      group.push(transaction);
      groups.set(key, group);
    }

    return groups;
  }

  /**
   * Filter transactions
   */
  filter(predicate: (transaction: ParsedTransaction) => boolean): DataAggregator {
    return new DataAggregator(this.data.filter(predicate));
  }

  /**
   * Map transactions
   */
  map<T>(fn: (transaction: ParsedTransaction) => T): T[] {
    return this.data.map(fn);
  }

  /**
   * Reduce transactions
   */
  reduce<T>(fn: (acc: T, transaction: ParsedTransaction) => T, initial: T): T {
    return this.data.reduce(fn, initial);
  }

  /**
   * Get month key
   */
  private getMonthKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  /**
   * Get period key
   */
  private getPeriodKey(date: Date, period: 'day' | 'week' | 'month' | 'year'): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    switch (period) {
      case 'day':
        return `${year}-${month}-${day}`;
      case 'week':
        const weekNum = this.getWeekNumber(date);
        return `${year}-W${String(weekNum).padStart(2, '0')}`;
      case 'month':
        return `${year}-${month}`;
      case 'year':
        return `${year}`;
    }
  }

  /**
   * Get ISO week number
   */
  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  /**
   * Export to JSON
   */
  toJSON(): string {
    return JSON.stringify(this.data, null, 2);
  }

  /**
   * Export to CSV
   */
  toCSV(): string {
    if (this.data.length === 0) return '';

    const headers = ['ID', 'Date', 'Description', 'Amount', 'Category', 'Type'];
    const rows = this.data.map(t => [
      t.id,
      t.date.toISOString().split('T')[0],
      t.description,
      t.amount.toFixed(2),
      t.category,
      t.type,
    ]);

    return [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
  }
}

/**
 * Stream processor for large datasets
 */
export class StreamProcessor {
  async *processChunks<T>(
    items: T[],
    chunkSize: number = 100
  ): AsyncGenerator<T[]> {
    for (let i = 0; i < items.length; i += chunkSize) {
      yield items.slice(i, i + chunkSize);
      await new Promise(resolve => setTimeout(resolve, 0)); // Yield to event loop
    }
  }

  async processWithWorker<T, R>(
    items: T[],
    processor: (item: T) => R
  ): Promise<R[]> {
    return Promise.all(items.map(item => 
      new Promise<R>(resolve => {
        setTimeout(() => resolve(processor(item)), 0);
      })
    ));
  }
}

/**
 * Advanced query builder
 */
export class QueryBuilder {
  private filters: Array<(item: any) => boolean> = [];

  where(field: string, operator: string, value: any): this {
    this.filters.push(item => {
      switch (operator) {
        case '=': return item[field] === value;
        case '!=': return item[field] !== value;
        case '>': return item[field] > value;
        case '<': return item[field] < value;
        case '>=': return item[field] >= value;
        case '<=': return item[field] <= value;
        case 'in': return Array.isArray(value) && value.includes(item[field]);
        case 'like': return String(item[field]).includes(String(value));
        default: return true;
      }
    });
    return this;
  }

  execute<T>(data: T[]): T[] {
    return data.filter(item => 
      this.filters.every(filter => filter(item))
    );
  }
}
