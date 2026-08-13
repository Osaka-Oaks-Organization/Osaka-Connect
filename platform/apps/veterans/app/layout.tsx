import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Osaka Oaks LLC · VeteransConnect',
    template: '%s · Osaka Oaks LLC',
  },
  description:
    'Osaka Oaks LLC — SDVOSB IT services (cloud, DevSecOps, identity) and VeteransConnect, a unified VA benefits platform. Melvin Jarrel Spiller; partnering with Shaun Coombs.',
};

const themeInit = `(function(){try{var k='oo-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
