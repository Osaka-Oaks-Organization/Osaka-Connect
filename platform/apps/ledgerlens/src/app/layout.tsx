import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/theme-provider';
import { SessionProvider } from '@/components/providers/SessionProvider';
import { AuthNav } from '@/components/AuthNav';
import { DemoRouteMap } from '@/components/demo-route-map';
import { LedgerProvider } from '@/components/ledger-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'LedgerLens — Financial Clarity',
  description:
    'Track income, expenses, debt-to-income, and forecasts. Upload statements for OCR and turn PDFs into tables.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
      </head>
      <body>
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <LedgerProvider>
              <AuthNav />
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <DemoRouteMap />
              </div>
              {children}
            </LedgerProvider>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
