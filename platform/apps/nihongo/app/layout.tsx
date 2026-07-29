import type { Metadata } from 'next';
import { LocaleProvider } from '@/components/LocaleProvider';
import { LearnerProvider } from '@/components/LearnerProvider';
import { ThemeProvider } from '@/components/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nihongo Connect Quest',
  description:
    'Kawaii Japanese for kids and adults — games, curriculum, and live military time for Austin, TX and Fujinomiya, Shizuoka.',
};

/** Runs before paint so light/dark matches localStorage (no flash). */
const themeInitScript = `
(function(){
  try {
    var raw = localStorage.getItem('ncq-theme');
    var theme = (raw === 'dark' || raw === 'night') ? 'dark'
      : (raw === 'light' || raw === 'kawaii') ? 'light'
      : 'light';
    var root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
    root.style.colorScheme = theme;
    var loc = localStorage.getItem('ncq-locale');
    if (loc === 'en' || loc === 'ja') {
      root.lang = loc;
      root.dataset.locale = loc;
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning data-theme="light">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <LocaleProvider>
            <LearnerProvider>{children}</LearnerProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
