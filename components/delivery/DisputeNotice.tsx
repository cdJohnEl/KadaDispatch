import type { Delivery } from '@/lib/types';

export function DisputeNotice({ dispute }: { dispute: Delivery['dispute'] }) {
  if (!dispute) return null;
  return (
    <div className="rounded-lg bg-red-50 p-3 text-sm text-red-900">
      <p className="font-medium">
        {dispute.open ? 'Dispute open' : 'Dispute resolved'} (raised by the {dispute.openedBy})
      </p>
      <p>{dispute.reason}</p>
      {dispute.resolution && <p className="mt-1">Decision: {dispute.resolution}</p>}
    </div>
  );
}
