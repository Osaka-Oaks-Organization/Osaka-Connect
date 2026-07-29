import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'VeteransConnect',
  description:
    'Track benefits claims, service history, and VA status — keyed by person_id from the Profile Service.',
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
