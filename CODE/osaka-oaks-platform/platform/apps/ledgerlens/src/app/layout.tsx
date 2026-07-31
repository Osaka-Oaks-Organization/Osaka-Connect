import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/theme-provider';
import { GlobalNav } from '@/components/GlobalNav';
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
      <body className="min-h-screen antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <GlobalNav />
          <main id="main">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
