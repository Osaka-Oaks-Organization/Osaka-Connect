import type { Metadata } from 'next';
import { LocaleProvider } from '@/components/LocaleProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nihongo Connect Quest',
  description:
    'Self-learning Japanese — word of the day, Austin & Shizuoka weather, dictionary, AI Sensei, games, and curriculum.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
