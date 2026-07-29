import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'VC Staff',
  description: 'Workforce console for VeteransConnect staff — Okta + Profile Service.',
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
