import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Lead Manager',
  description: 'Add and track sales leads.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* Browser extensions such as Grammarly add attributes to <body> before
          React hydrates; ignore that mismatch rather than warning on it. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
