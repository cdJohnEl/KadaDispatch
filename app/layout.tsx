import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { SiteNotice } from '@/components/SiteNotice';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const archivo = Archivo({
  // The naira sign is in latin-ext.
  subsets: ['latin', 'latin-ext'],
  axes: ['wdth'],
  variable: '--font-archivo',
});

const title = 'KadaDispatch: delivery that ends with a code';
const description =
  'For sellers and dispatch riders in Nigeria. Post a delivery, share a tracking link, and finish it with a 6-digit code from your customer.';

export const metadata: Metadata = {
  metadataBase: new URL('https://kadadispatch.vercel.app'),
  title,
  description,
  openGraph: { title, description, siteName: 'KadaDispatch', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#2036B6',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <ErrorBoundary>
          <SiteNotice />
          {children}
          <Toaster position="top-center" theme="light" style={{ fontFamily: 'inherit' }} />
        </ErrorBoundary>
      </body>
    </html>
  );
}
