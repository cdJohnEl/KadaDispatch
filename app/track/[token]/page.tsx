import type { Metadata } from 'next';
import { TrackingPage } from '@/components/tracking/TrackingPage';

// The link itself is the key, so keep it out of search engines and referrers.
export const metadata: Metadata = {
  title: 'Track your delivery - KadaDispatch',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <TrackingPage token={(await params).token} />;
}
