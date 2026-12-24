/** Pickup and drop-off joined by the strap, so the direction is clear at a glance. */
export function Addresses({ pickup, dropoff }: { pickup: string; dropoff: string }) {
  return (
    <dl className="relative space-y-4 pl-7">
      <span aria-hidden="true" className="absolute bottom-8 left-[5px] top-3 w-1 bg-primary" />
      {[
        { label: 'Pickup', value: pickup, dot: 'bg-primary' },
        { label: 'Drop-off', value: dropoff, dot: 'bg-brand-red' },
      ].map(({ label, value, dot }) => (
        <div key={label} className="relative">
          <span aria-hidden="true" className={`absolute -left-7 top-1 h-3.5 w-3.5 rounded-sm ${dot}`} />
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
