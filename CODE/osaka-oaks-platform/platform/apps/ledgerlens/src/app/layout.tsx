import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/theme-provider';
import { GlobalNav } from '@/components/GlobalNav';
import { SiteFooter } from '@/components/SiteFooter';
import { MiniCalendar } from '@/components/mini-calendar';
import { auth } from '@/auth';
import { Providers } from './providers';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'LedgerLens — Osaka Oaks LLC',
  description:
    'Official LedgerLens site of Osaka Oaks LLC (UEI MUGPMK51DFB4, CAGE 11WZ2), a Service-Disabled Veteran-Owned Small Business. Track income, expenses, and forecasts.',
  metadataBase: new URL('https://osakaoaks.org'),
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Instrument+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Providers session={session}>
            <GlobalNav initialSession={session} />
            <main id="main" className="flex-1">
              {children}
            </main>
            {session?.user ? <MiniCalendar /> : null}
            {session?.user ? (
              <footer className="app-footer-slim" role="contentinfo">
                <p>
                  LedgerLens · Osaka Oaks LLC ·{' '}
                  <a href="/contact">Contact</a>
                </p>
              </footer>
            ) : (
              <SiteFooter />
            )}
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
