export const metadata = {
  title: 'VeteransConnect — smoke',
  description: 'Full-stack preview (Vercel + Firebase + Profile Service)',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui', margin: '2rem' }}>{children}</body>
    </html>
  );
}
