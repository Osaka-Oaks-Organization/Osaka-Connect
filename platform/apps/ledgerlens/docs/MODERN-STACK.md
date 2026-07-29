# Modern JavaScript Stack - LedgerLens

Complete setup with shadcn/ui, dark mode, parsers, aggregators, and modern dev tools.

---

## 🎨 Tech Stack

### UI & Styling
- ✅ **shadcn/ui** - Beautiful component library
- ✅ **Tailwind CSS** - Utility-first CSS
- ✅ **Radix UI** - Accessible component primitives
- ✅ **Lucide React** - Modern icon library
- ✅ **next-themes** - Dark mode support

### Data Processing
- ✅ **Custom Parser** - Text, CSV, JSON parsing
- ✅ **Data Aggregator** - Financial data aggregation
- ✅ **Stream Processor** - Large dataset handling
- ✅ **Query Builder** - Advanced filtering

### Developer Tools
- ✅ **Logger** - Advanced logging system
- ✅ **Performance Monitor** - Measure execution time
- ✅ **Storage** - Type-safe local storage
- ✅ **Event Emitter** - Event-driven architecture
- ✅ **Validators** - Email, phone, credit card validation
- ✅ **Formatters** - Currency, date, number formatting

---

## 📦 Installation

### 1. Install Dependencies

```bash
cd apps/ledgerlens

# Core dependencies
pnpm add next react react-dom

# shadcn/ui dependencies
pnpm add @radix-ui/react-dropdown-menu @radix-ui/react-slot
pnpm add class-variance-authority clsx tailwind-merge
pnpm add lucide-react

# Tailwind & styling
pnpm add -D tailwindcss postcss autoprefixer
pnpm add tailwindcss-animate

# Dark mode
pnpm add next-themes

# TypeScript
pnpm add -D typescript @types/react @types/node
```

### 2. Initialize shadcn/ui

```bash
npx shadcn-ui@latest init

# Select:
# Style: Default
# Base color: Slate
# CSS variables: Yes
```

### 3. Add Components

```bash
# Add all shadcn components used
npx shadcn-ui@latest add button
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add card
npx shadcn-ui@latest add table
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add input
npx shadcn-ui@latest add label
```

---

## 🌙 Dark Mode Setup

### 1. Add Theme Provider to `_app.tsx`

```typescript
import { ThemeProvider } from '@/components/theme-provider'
import '@/styles/globals.css'

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <Component {...pageProps} />
    </ThemeProvider>
  )
}
```

### 2. Add Theme Toggle to Your Layout

```typescript
import { ThemeToggle } from '@/components/theme-toggle'

export function Header() {
  return (
    <header className="flex justify-between items-center p-4">
      <h1>LedgerLens</h1>
      <ThemeToggle />
    </header>
  )
}
```

### 3. Use Theme-Aware Colors

```tsx
<div className="bg-background text-foreground">
  <Card className="bg-card text-card-foreground">
    <Button variant="default">Primary Action</Button>
    <Button variant="secondary">Secondary Action</Button>
  </Card>
</div>
```

---

## 🔧 Parser & Aggregator Usage

### Parse Financial Documents

```typescript
import { DataParser } from '@/lib/parser'

const parser = new DataParser()

// Parse text
const text = `
01/15/2024 Starbucks Coffee $5.75
01/16/2024 Shell Gas Station $45.00
01/17/2024 Amazon Purchase $129.99
`

const transactions = parser.extractTransactions(text)
console.log(transactions)
// [
//   { date: Date, description: 'Starbucks Coffee', amount: 5.75, category: 'Food & Dining' },
//   { date: Date, description: 'Shell Gas Station', amount: 45.00, category: 'Transportation' },
//   ...
// ]
```

### Parse CSV

```typescript
const csv = `Date,Description,Amount
01/15/2024,Grocery Store,85.42
01/16/2024,Gas Station,45.00`

// Streaming parser
for await (const record of parser.parseCSV(csv)) {
  console.log(record)
  // { Date: '01/15/2024', Description: 'Grocery Store', Amount: '85.42' }
}
```

### Aggregate Data

```typescript
import { DataAggregator } from '@/lib/parser'

const aggregator = new DataAggregator(transactions)

// Get aggregated data
const summary = aggregator.aggregate()
console.log(summary)
// {
//   totalIncome: 5420,
//   totalExpenses: 3280,
//   netBalance: 2140,
//   categoryBreakdown: Map { 'Food & Dining' => 450, ... },
//   monthlyTrends: Map { '2024-01' => 3280, ... },
//   topExpenses: [...]
// }

// Filter and chain
const foodExpenses = aggregator
  .filter(t => t.category === 'Food & Dining')
  .aggregate()

// Group by period
const monthlyGroups = aggregator.groupByPeriod('month')
for (const [month, transactions] of monthlyGroups) {
  console.log(`${month}: ${transactions.length} transactions`)
}

// Export
const csvExport = aggregator.toCSV()
const jsonExport = aggregator.toJSON()
```

### Advanced Query Builder

```typescript
import { QueryBuilder } from '@/lib/parser'

const query = new QueryBuilder()
  .where('amount', '>', 100)
  .where('category', '=', 'Shopping')
  .where('date', '>=', new Date('2024-01-01'))

const results = query.execute(transactions)
```

---

## 🛠️ Developer Tools Usage

### Logger

```typescript
import { Logger } from '@/lib/dev-tools'

const logger = Logger.getInstance()
logger.setLevel('debug')

logger.debug('Debug message', { data: 'value' })
logger.info('Info message')
logger.warn('Warning message')
logger.error('Error message', new Error('Something went wrong'))
```

### Performance Monitoring

```typescript
import { PerformanceMonitor } from '@/lib/dev-tools'

const monitor = new PerformanceMonitor()

// Manual timing
monitor.start('data-processing')
// ... do work ...
monitor.end('data-processing') // ⏱️ data-processing: 125.43ms

// Sync function
const result = monitor.measure('calculation', () => {
  return heavyCalculation()
})

// Async function
const data = await monitor.measureAsync('api-call', async () => {
  return await fetch('/api/data')
})
```

### Type-Safe Storage

```typescript
import { Storage } from '@/lib/dev-tools'

interface UserPreferences {
  theme: 'light' | 'dark'
  currency: string
  notifications: boolean
}

const storage = new Storage<UserPreferences>('ledgerlens')

// Type-safe set/get
storage.set('preferences', {
  theme: 'dark',
  currency: 'USD',
  notifications: true
})

const prefs = storage.get('preferences')
// prefs is typed as UserPreferences | null

storage.remove('preferences')
storage.clear()
```

### Event Emitter

```typescript
import { EventEmitter } from '@/lib/dev-tools'

interface Events {
  'transaction:added': { id: string; amount: number }
  'budget:updated': { period: string; amount: number }
  'user:logout': void
}

const events = new EventEmitter<Events>()

// Subscribe
const unsubscribe = events.on('transaction:added', (data) => {
  console.log('New transaction:', data.id, data.amount)
})

// Emit
events.emit('transaction:added', { id: 'txn_123', amount: 50.00 })

// One-time listener
events.once('user:logout', () => {
  console.log('User logged out')
})

// Unsubscribe
unsubscribe()
```

### Debounce & Throttle

```typescript
import { debounce, throttle } from '@/lib/dev-tools'

// Debounce search input
const handleSearch = debounce((query: string) => {
  console.log('Searching for:', query)
}, 300)

// Throttle scroll handler
const handleScroll = throttle(() => {
  console.log('Scrolling...')
}, 100)
```

### Retry with Backoff

```typescript
import { retry } from '@/lib/dev-tools'

const data = await retry(
  async () => {
    const response = await fetch('/api/data')
    if (!response.ok) throw new Error('Failed')
    return response.json()
  },
  {
    maxAttempts: 3,
    delay: 1000,
    backoff: 2 // Exponential: 1s, 2s, 4s
  }
)
```

### Validators

```typescript
import { Validators } from '@/lib/dev-tools'

Validators.email('test@example.com') // true
Validators.phone('(555) 123-4567') // true
Validators.url('https://example.com') // true
Validators.creditCard('4532015112830366') // true (Luhn check)
Validators.ssn('123-45-6789') // true
Validators.zipCode('12345-6789') // true
```

### Formatters

```typescript
import { Formatters } from '@/lib/dev-tools'

Formatters.currency(1234.56) // "$1,234.56"
Formatters.currency(1234.56, 'EUR') // "€1,234.56"
Formatters.number(1234.567, 2) // "1,234.57"
Formatters.percentage(0.3542, 1) // "35.4%"
Formatters.date(new Date(), 'medium') // "Jan 15, 2024"
Formatters.dateTime(new Date()) // "Jan 15, 2024, 3:30 PM"
Formatters.phone('5551234567') // "(555) 123-4567"
Formatters.fileSize(1536) // "1.5 KB"
```

### Deep Clone & Merge

```typescript
import { deepClone, deepMerge } from '@/lib/dev-tools'

const original = { a: 1, b: { c: 2 } }
const cloned = deepClone(original)
cloned.b.c = 3 // original.b.c is still 2

const merged = deepMerge(
  { a: 1, b: { c: 2 } },
  { b: { d: 3 }, e: 4 }
)
// { a: 1, b: { c: 2, d: 3 }, e: 4 }
```

---

## 🎨 shadcn/ui Components

### Button

```tsx
import { Button } from '@/components/ui/button'

<Button variant="default">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="destructive">Delete</Button>
<Button size="sm">Small</Button>
<Button size="lg">Large</Button>
<Button size="icon"><TrashIcon /></Button>
```

### Card

```tsx
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

<Card>
  <CardHeader>
    <CardTitle>Monthly Budget</CardTitle>
    <CardDescription>Track your spending</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Content goes here</p>
  </CardContent>
</Card>
```

### Table

```tsx
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Date</TableHead>
      <TableHead>Description</TableHead>
      <TableHead className="text-right">Amount</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    {transactions.map(t => (
      <TableRow key={t.id}>
        <TableCell>{t.date}</TableCell>
        <TableCell>{t.description}</TableCell>
        <TableCell className="text-right">{Formatters.currency(t.amount)}</TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>
```

---

## 🚀 Complete Example

```typescript
import { useState, useEffect } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { DataParser, DataAggregator } from '@/lib/parser'
import { Logger, PerformanceMonitor, Formatters } from '@/lib/dev-tools'

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const logger = Logger.getInstance()
  const monitor = new PerformanceMonitor()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    await monitor.measureAsync('load-data', async () => {
      const parser = new DataParser()
      const transactions = parser.extractTransactions(sampleText)
      
      const aggregator = new DataAggregator(transactions)
      const data = aggregator.aggregate()
      
      setSummary(data)
      logger.info('Data loaded', { transactions: transactions.length })
    })
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="container flex justify-between items-center h-16">
          <h1 className="text-2xl font-bold">LedgerLens</h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="container py-8">
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Income</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">
                {summary && Formatters.currency(summary.totalIncome)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-red-600">
                {summary && Formatters.currency(summary.totalExpenses)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">
                {summary && Formatters.currency(summary.netBalance)}
              </p>
            </CardContent>
          </Card>
        </div>

        <Button onClick={loadData} className="mt-4">
          Refresh Data
        </Button>
      </main>
    </div>
  )
}
```

---

## 📚 Free Libraries Used

| Library | Purpose | License |
|---------|---------|---------|
| **shadcn/ui** | Component library | MIT |
| **Tailwind CSS** | Styling | MIT |
| **Radix UI** | Primitives | MIT |
| **Lucide React** | Icons | ISC |
| **next-themes** | Dark mode | MIT |
| **class-variance-authority** | Variants | Apache-2.0 |
| **tailwind-merge** | Class merging | MIT |
| **clsx** | Class names | MIT |

All tools are **100% free** and open source!

---

## ✅ Features Checklist

- ✅ shadcn/ui components
- ✅ Dark mode toggle
- ✅ Theme provider
- ✅ Tailwind CSS configuration
- ✅ Text parser (dates, amounts, emails)
- ✅ CSV parser with streaming
- ✅ JSON parser with validation
- ✅ Data aggregator
- ✅ Query builder
- ✅ Stream processor
- ✅ Logger with levels
- ✅ Performance monitor
- ✅ Debounce & throttle
- ✅ Retry with backoff
- ✅ Type-safe storage
- ✅ Event emitter
- ✅ Validators (email, phone, CC, SSN, etc.)
- ✅ Formatters (currency, date, number, etc.)
- ✅ Deep clone & merge
- ✅ Async queue

---

**Your modern JavaScript stack is ready!** 🚀

All libraries are free, open source, and production-ready.
