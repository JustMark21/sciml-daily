import type { Metadata, Viewport } from 'next';
import Nav from '@/components/Nav';
import './globals.css';

export const metadata: Metadata = {
  title: 'SciML Daily',
  description: 'Daily arXiv streaks for Scientific ML, Neural ODEs, PINNs & differentiable programming.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SciML Daily',
  },
  icons: {
    apple: '/icons/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1, // prevent pinch-to-zoom
  userScalable: false,
  viewportFit: 'cover', // respect iPhone notch/safe-area
  themeColor: '#0a0a0a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-bg font-mono text-white antialiased">
        <Nav />
        <main className="pt-16 pb-8">{children}</main>
      </body>
    </html>
  );
}
