# Quick Setup - Modern Stack

Get up and running with shadcn/ui, dark mode, and modern JavaScript tools in 5 minutes.

---

## 🚀 Quick Start

### Step 1: Install All Dependencies

```bash
cd apps/ledgerlens

# Install all at once
pnpm add \
  @radix-ui/react-dropdown-menu \
  @radix-ui/react-slot \
  class-variance-authority \
  clsx \
  tailwind-merge \
  lucide-react \
  next-themes \
  tailwindcss-animate

# Dev dependencies
pnpm add -D \
  tailwindcss \
  postcss \
  autoprefixer \
  @types/node
```

### Step 2: Configuration Files Already Created ✅

- ✅ `components.json` - shadcn/ui config
- ✅ `tailwind.config.js` - Tailwind with dark mode
- ✅ `src/styles/globals.css` - CSS variables for themes
- ✅ `src/lib/utils.ts` - cn() utility
- ✅ `src/lib/parser.ts` - Parser & aggregator
- ✅ `src/lib/dev-tools.ts` - Developer utilities
- ✅ `src/components/theme-provider.tsx` - Theme context
- ✅ `src/components/theme-toggle.tsx` - Toggle button
- ✅ `src/components/ui/button.tsx` - Button component
- ✅ `src/components/ui/dropdown-menu.tsx` - Dropdown component

### Step 3: Add More shadcn/ui Components (Optional)

```bash
# Add components as needed
npx shadcn-ui@latest add card
npx shadcn-ui@latest add table
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add input
npx shadcn-ui@latest add label
npx shadcn-ui@latest add select
npx shadcn-ui@latest add checkbox
npx shadcn-ui@latest add switch
```

### Step 4: Update `_app.tsx`

```typescript
import { ThemeProvider } from '@/components/theme-provider'
import '@/styles/globals.css'
import type { AppProps } from 'next/app'

export default function App({ Component, pageProps }: AppProps) {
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

### Step 5: Use in Your Pages

```typescript
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { DataParser, DataAggregator } from '@/lib/parser'
import { Formatters } from '@/lib/dev-tools'

export default function Page() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="container flex justify-between items-center h-16">
          <h1 className="text-2xl font-bold">LedgerLens</h1>
          <ThemeToggle />
        </div>
      </header>
      
      <main className="container py-8">
        <Button>Click me</Button>
      </main>
    </div>
  )
}
```

---

## 📦 Package.json Dependencies

Add these to your `package.json`:

```json
{
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-slot": "^1.0.2",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0",
    "lucide-react": "^0.index445.0",
    "next-themes": "^0.2.1",
    "tailwindcss-animate": "^1.0.7"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.48",
    "tailwindcss": "^3.4.1",
    "postcss": "^8.4.33",
    "autoprefixer": "^10.4.17"
  }
}
```

---

## 🎨 Usage Examples

### Dark Mode

```tsx
// Automatic toggle in header
import { ThemeToggle } from '@/components/theme-toggle'

<ThemeToggle />

// Manual theme control
import { useTheme } from 'next-themes'

function MyComponent() {
  const { theme, setTheme } = useTheme()
  
  return (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      Toggle Theme
    </button>
  )
}
```

### Parser & Aggregator

```tsx
import { DataParser, DataAggregator } from '@/lib/parser'

// Parse financial data
const parser = new DataParser()
const transactions = parser.extractTransactions(textData)

// Aggregate
const aggregator = new DataAggregator(transactions)
const summary = aggregator.aggregate()

console.log(summary.totalIncome) // 5420
console.log(summary.totalExpenses) // 3280
console.log(summary.netBalance) // 2140

// Export
const csv = aggregator.toCSV()
const json = aggregator.toJSON()
```

### Developer Tools

```tsx
import { Logger, PerformanceMonitor, Formatters, Validators } from '@/lib/dev-tools'

// Logging
const logger = Logger.getInstance()
logger.info('User logged in', { userId: '123' })

// Performance
const monitor = new PerformanceMonitor()
monitor.start('api-call')
await fetch('/api/data')
monitor.end('api-call') // ⏱️ api-call: 245.32ms

// Formatting
Formatters.currency(1234.56) // "$1,234.56"
Formatters.date(new Date()) // "Jan 15, 2024"

// Validation
Validators.email('user@example.com') // true
Validators.creditCard('4532015112830366') // true
```

---

## 🎯 Quick Test

Create `pages/test.tsx`:

```tsx
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { DataParser } from '@/lib/parser'
import { Formatters } from '@/lib/dev-tools'

export default function TestPage() {
  const testParsing = () => {
    const parser = new DataParser()
    const text = '01/15/2024 Coffee Shop $5.75'
    const transactions = parser.extractTransactions(text)
    console.log(transactions)
    alert(`Parsed ${transactions.length} transactions!`)
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-bold">Modern Stack Test</h1>
          <ThemeToggle />
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Button Variants</h2>
          <div className="flex gap-2 flex-wrap">
            <Button variant="default">Default</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Formatters</h2>
          <div className="space-y-2 font-mono">
            <p>Currency: {Formatters.currency(1234.56)}</p>
            <p>Percentage: {Formatters.percentage(0.3542)}</p>
            <p>Date: {Formatters.date(new Date())}</p>
            <p>File Size: {Formatters.fileSize(1536000)}</p>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Parser Test</h2>
          <Button onClick={testParsing}>Test Parser</Button>
        </div>

        <div className="p-6 bg-card text-card-foreground rounded-lg border">
          <h3 className="text-xl font-semibold mb-2">Theme-Aware Card</h3>
          <p className="text-muted-foreground">
            This card automatically adapts to light and dark themes!
          </p>
        </div>
      </div>
    </div>
  )
}
```

Visit http://localhost:3002/test to see everything working!

---

## ✅ Verification Checklist

After setup, verify:

- [ ] Dark mode toggle appears and works
- [ ] Theme switches between light/dark/system
- [ ] Button components render correctly
- [ ] Colors adapt to theme
- [ ] Parser extracts transactions from text
- [ ] Aggregator calculates totals
- [ ] Formatters display correctly
- [ ] Validators return true/false
- [ ] Logger outputs to console
- [ ] No TypeScript errors

---

## 🐛 Troubleshooting

### "Cannot find module '@/components/...'"

Update `tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### "Tailwind classes not working"

Make sure `globals.css` is imported in `_app.tsx`:

```typescript
import '@/styles/globals.css'
```

### "Dark mode not switching"

Wrap app in ThemeProvider:

```typescript
<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
  <Component {...pageProps} />
</ThemeProvider>
```

### "shadcn component not found"

Install it:

```bash
npx shadcn-ui@latest add <component-name>
```

---

## 📚 Documentation

- **shadcn/ui**: https://ui.shadcn.com
- **Tailwind CSS**: https://tailwindcss.com
- **Radix UI**: https://www.radix-ui.com
- **Lucide Icons**: https://lucide.dev
- **next-themes**: https://github.com/pacocoursey/next-themes

---

## 🎉 You're All Set!

Your modern JavaScript stack is ready with:

✅ **shadcn/ui** - Beautiful, accessible components
✅ **Dark mode** - System-aware theme switching
✅ **Parser & Aggregator** - Financial data processing
✅ **Developer tools** - Logging, monitoring, validation
✅ **100% Free** - All open source libraries

Start building amazing features! 🚀
