# LedgerLens - Financial Management Platform

A modern financial management application built with Next.js, TypeScript, and Tailwind CSS.

## Features

### Core Features
- ✅ **Next.js 14** - React framework with App Router
- ✅ **TypeScript** - Type-safe code throughout
- ✅ **Tailwind CSS** - Utility-first styling
- ✅ **Dark/Light Theme Toggle** - Full theme support with persistence
- ✅ **Responsive Layout** - Mobile-first design

### Financial Features
- ✅ **Frequency Aggregator** - Smart income/expense frequency tracking
  - Weekly, Biweekly, Monthly, Quarterly, Yearly support
  - Automatic monthly equivalent conversion
  - Bulk frequency application to all hits
- ✅ **OCR Document Processing** - Extract financial data from PDFs
  - Smart frequency detection from text ("biweekly payroll", "monthly rent")
  - Amount extraction and categorization
- ✅ **Python Decimal Backend** - Precise financial calculations
  - No floating-point errors
  - Accurate period-based forecasting
- ✅ **Category Routing** - Income, Expense, Debt tracking
- ✅ **Financial Forecasting** - Multi-period projections
- ✅ **Debt Management** - Track and manage debt accounts

## Getting Started

### Prerequisites

- Node.js 18+ and npm/pnpm

### Installation

```bash
# Install dependencies
npm install
# or
pnpm install

# Start development server
npm run dev
# or
pnpm dev
```

The app will be available at `http://localhost:3000`

## Available Scripts

- `npm run dev` - Start Next.js development server (port 3001)
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Type check without emitting files
- `npm run test` - Run tests with Vitest
- `npm run deploy:vercel` - Deploy to Vercel production

## Using the Frequency Aggregator

### Document Processing Page
Visit `http://localhost:3001/workspace/documents` to:

1. **Upload PDF documents** - OCR automatically extracts amounts
2. **Set frequency for each hit**:
   - Weekly
   - Biweekly
   - Monthly
   - Quarterly
   - Yearly
3. **Apply default frequency** - Use "Apply to all hits" for bulk updates
4. **View monthly equivalents** - See converted amounts (e.g., biweekly $1,048.61 → $2,271.99/mo)
5. **Route to categories** - Send to Income, Expense, or Debt trackers

### Smart OCR Detection
The system automatically detects frequencies from text:
- "biweekly payroll" → Biweekly
- "monthly rent" → Monthly  
- "quarterly taxes" → Quarterly
- "annual insurance" → Yearly

### Python Decimal Precision
All financial calculations use Python's Decimal library for exact arithmetic:
- No rounding errors
- Accurate frequency conversions
- Precise multi-period forecasting

## Project Structure

```
src/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes
│   │   ├── calc/             # Python calculation service proxy
│   │   └── pdf/extract/      # PDF OCR extraction
│   ├── workspace/
│   │   ├── documents/        # Document processing with frequency
│   │   └── debt/             # Debt management
│   ├── forecast/             # Financial forecasting
│   ├── contact/              # Contact page
│   ├── layout.tsx            # Root layout with theme
│   └── globals.css           # Global styles
├── components/               # Reusable React components
│   ├── ledger-ui.tsx         # Core ledger interface
│   ├── SiteFooter.tsx        # Site footer
│   └── debt-store.tsx        # Debt state management
├── domain/                   # Business logic
│   ├── finance.ts            # Financial calculations
│   ├── pdf-amounts.ts        # Amount extraction & frequency
│   └── debt.ts               # Debt domain logic
├── lib/                      # Utilities
│   ├── pdf-local.ts          # PDF processing
│   └── parser.ts             # Text parsing
calc-service/                 # Python Decimal service
└── calculate.py              # Precise financial math

## Theme Toggle

The theme toggle is located in the header and supports:
- Light mode
- Dark mode
- System preference detection
- Local storage persistence

## Technology Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **React 18** - UI library
- **TypeScript 5** - Type safety
- **Tailwind CSS 3** - Styling
- **shadcn/ui** - Component library
- **Lucide React** - Icons

### Backend & Processing
- **Python 3** - Calculation service with Decimal precision
- **Next.js API Routes** - Backend API endpoints
- **PDF.js / unpdf** - PDF parsing and OCR
- **Vitest** - Unit testing

### DevOps
- **Docker** - Containerization
- **Vercel** - Deployment platform
- **GitLab CI/CD** - Source control and automation

## Docker Support

```bash
# Build and run with Docker
docker-compose up --build

# Or build manually
docker build -t ledgerlens .
docker run -p 3000:3000 ledgerlens
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT
