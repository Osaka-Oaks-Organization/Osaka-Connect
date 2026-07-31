# LedgerLens - Financial Management Platform

A modern financial management application built with React, TypeScript, Vite, and Tailwind CSS.

## Features

- ✅ **React Router DOM** - Full routing implementation
- ✅ **TypeScript** - Type-safe code throughout
- ✅ **Advanced JavaScript** - Modern ES6+ features
- ✅ **Tailwind CSS** - Utility-first styling
- ✅ **Dark/Light Theme Toggle** - Full theme support with persistence
- ✅ **Vite** - Lightning-fast development
- ✅ **HTML5** - Semantic markup
- ✅ **Mock Backend API** - Ready for real backend integration
- ✅ **Responsive Layout** - Mobile-first design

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

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run type-check` - Type check without emitting files

## Project Structure

```
src/
├── api/              # Backend API mock
├── components/       # Reusable components
│   ├── Header.tsx    # Navigation with theme toggle
│   ├── Footer.tsx
│   └── Layout.tsx
├── contexts/         # React contexts
│   └── ThemeContext.tsx  # Theme management
├── pages/           # Page components (routes)
│   ├── HomePage.tsx
│   ├── DashboardPage.tsx
│   ├── FeaturesPage.tsx
│   ├── AboutPage.tsx
│   └── ContactPage.tsx
├── lib/             # Utilities
│   └── utils.ts
├── App.tsx          # Main app with routing
├── main.tsx         # Entry point
└── index.css        # Global styles with Tailwind

## Theme Toggle

The theme toggle is located in the header and supports:
- Light mode
- Dark mode
- System preference detection
- Local storage persistence

## Technology Stack

- **React 18** - UI library
- **TypeScript 5** - Type safety
- **Vite 5** - Build tool
- **React Router DOM 6** - Routing
- **Tailwind CSS 3** - Styling
- **Lucide React** - Icons
- **HTML5** - Semantic markup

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
