import type { Delivery } from '@/lib/types';

export function DisputeNotice({ dispute }: { dispute: Delivery['dispute'] }) {
  if (!dispute) return null;
  return (
    <div className="rounded-md bg-problem p-4 text-sm">
      <p className="font-bold text-destructive">
        {dispute.open ? 'Dispute open' : 'Dispute resolved'} (raised by the {dispute.openedBy})
      </p>
      <p>{dispute.reason}</p>
      {dispute.resolution && <p className="mt-1">Decision: {dispute.resolution}</p>}
    </div>
  );
}
