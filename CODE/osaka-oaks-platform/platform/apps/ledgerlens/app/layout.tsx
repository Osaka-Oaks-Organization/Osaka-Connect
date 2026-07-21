import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LedgerLens — see the money clearly',
  description:
    'Track income, expenses, debt-to-income, and forecasts. Upload statements for OCR and turn PDFs into tables.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
