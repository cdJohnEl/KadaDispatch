import { isConfigured } from '@/lib/firebase';

export function SiteNotice() {
  if (!isConfigured) {
    return (
      <p role="status" className="bg-red-100 px-4 py-2 text-center text-sm text-red-900">
        This site is not connected to its database yet, so signing in will not work.
      </p>
    );
  }
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    return (
      <p role="status" className="bg-yellow-100 px-4 py-2 text-center text-sm text-yellow-900">
        Portfolio demo: no real deliveries or payments happen here. Please don&apos;t enter real
        names, addresses or phone numbers.
      </p>
    );
  }
  return null;
}
