import { naira } from '@/lib/format';

export interface Stat {
  label: string;
  value: string | number;
  note?: string;
}

/** Key figures in one block. The first is the one that matters most, so it is largest. */
export function Stats({ items: [lead, ...rest] }: { items: Stat[] }) {
  return (
    <dl className="overflow-hidden rounded-lg border bg-background">
      <div className="bg-primary p-5 text-primary-foreground sm:p-6">
        <dt className="font-semibold">{lead.label}</dt>
        <dd className="display mt-2 text-4xl sm:text-5xl">{lead.value}</dd>
        {lead.note && <dd className="mt-2 text-sm">{lead.note}</dd>}
      </div>
      <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {rest.map(({ label, value, note }) => (
          <div key={label} className="flex items-baseline justify-between gap-3 p-4 sm:block sm:p-5">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-xl font-bold sm:mt-1 sm:text-2xl">{value}</dd>
            {note && <dd className="text-sm text-muted-foreground">{note}</dd>}
          </div>
        ))}
      </div>
    </dl>
  );
}

export function StatsLoading() {
  return (
    <div role="status" className="h-60 animate-pulse rounded-lg bg-accent">
      <span className="sr-only">Loading</span>
    </div>
  );
}

interface SplitBarProps {
  title: string;
  parts: { name: string; value: number; className: string }[];
  money?: boolean;
  empty: string;
}

/** How one total divides up. Every part is labelled in words, so colour is never the only clue. */
export function SplitBar({ title, parts, money, empty }: SplitBarProps) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <section className="rounded-lg border bg-background p-5 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {total === 0 ? (
        <p className="mt-2 text-muted-foreground">{empty}</p>
      ) : (
        <>
          <div aria-hidden="true" className="mt-4 flex h-6 gap-0.5 overflow-hidden rounded">
            {parts
              .filter((part) => part.value > 0)
              .map((part) => (
                <div key={part.name} className={part.className} style={{ flexGrow: part.value, flexBasis: 0 }} />
              ))}
          </div>
          <ul className="mt-4 space-y-2">
            {parts.map((part) => (
              <li key={part.name} className="flex items-center gap-3">
                <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-sm ${part.className}`} />
                <span className="flex-1">{part.name}</span>
                <span className="font-semibold">{money ? naira(part.value) : part.value}</span>
                <span className="w-12 text-right text-sm text-muted-foreground">
                  {Math.round((part.value / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
