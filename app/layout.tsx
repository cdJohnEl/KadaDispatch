import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { SiteNotice } from '@/components/SiteNotice';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'KadaDispatch - Connect Sellers with Reliable Drivers',
  description: 'A delivery app for sellers and dispatch riders in Nigeria: post a delivery, track it, and confirm it with a code.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ErrorBoundary>
          <SiteNotice />
          {children}
          <Toaster />
        </ErrorBoundary>
      </body>
    </html>
  );
}