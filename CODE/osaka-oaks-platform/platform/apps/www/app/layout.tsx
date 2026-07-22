import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Osaka Oaks',
  description: 'Platform home — Nihongo Connect Quest, LedgerLens, VeteransConnect, and more.',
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
