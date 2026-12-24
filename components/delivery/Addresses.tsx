import { MapPin } from 'lucide-react';

export function Addresses({ pickup, dropoff }: { pickup: string; dropoff: string }) {
  return (
    <div className="space-y-2 text-sm">
      {[
        { label: 'Pickup', value: pickup, color: 'text-green-600' },
        { label: 'Drop-off', value: dropoff, color: 'text-red-600' },
      ].map(({ label, value, color }) => (
        <div key={label} className="flex items-start gap-2">
          <MapPin className={`h-4 w-4 mt-0.5 shrink-0 ${color}`} />
          <div>
            <div className="font-medium">{label}</div>
            <div className="text-muted-foreground">{value}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
