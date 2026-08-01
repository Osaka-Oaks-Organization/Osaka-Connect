import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/theme-provider';
import { GlobalNav } from '@/components/GlobalNav';
import { SiteFooter } from '@/components/SiteFooter';
import './globals.css';

export const metadata: Metadata = {
  title: 'LedgerLens — Osaka Oaks LLC',
  description:
    'Official LedgerLens site of Osaka Oaks LLC (UEI MUGPMK51DFB4, CAGE 11WZ2), a Service-Disabled Veteran-Owned Small Business. Track income, expenses, and forecasts.',
  metadataBase: new URL('https://osakaoaks.org'),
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
      <body className="flex min-h-screen flex-col antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <GlobalNav />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
