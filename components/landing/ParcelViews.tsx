'use client';

import { useState } from 'react';
import { naira } from '@/lib/format';
import { quote } from '@/lib/pricing';
import { cn } from '@/lib/utils';

const GOODS = 25000;
const price = quote({
  fromState: 'Lagos',
  toState: 'Lagos',
  weight: 1,
  fragile: false,
  feePaidBy: 'recipient',
  goodsAmount: GOODS,
});

const HIDDEN = null;

const FULL = {
  Pickup: '1 Example Street, Yaba, Lagos',
  'Drop-off': '2 Example Close, Ikeja, Lagos',
  Seller: 'Ada, 0800 000 0001',
  Driver: 'Tunde, 0800 000 0002',
  Recipient: 'Bisi, 0800 000 0003',
  'Cash at the door': naira(price.amountDue),
  'Delivery code': '407219',
};

type Facts = Record<keyof typeof FULL, string | null>;

const VIEWS: { name: string; note: string; facts: Facts }[] = [
  {
    name: 'Seller',
    note: 'You see the whole job, and you can always look up the code.',
    facts: { ...FULL, Seller: 'You' },
  },
  {
    name: 'Driver, before accepting',
    note: 'Enough to decide on the job. No street, no phone numbers, no code.',
    facts: {
      ...FULL,
      Pickup: 'Yaba, Lagos',
      'Drop-off': 'Ikeja, Lagos',
      Seller: 'Ada',
      Driver: 'Nobody yet',
      Recipient: HIDDEN,
      'Delivery code': HIDDEN,
    },
  },
  {
    name: 'Driver, after accepting',
    note: 'Addresses and phone numbers open up. The code never does.',
    facts: { ...FULL, Driver: 'You', 'Delivery code': HIDDEN },
  },
  {
    name: 'Recipient',
    note: 'Opens from a link, with no account. The code appears once the parcel is picked up.',
    facts: {
      ...FULL,
      Pickup: 'Yaba, Lagos',
      'Drop-off': 'Ikeja, Lagos',
      Seller: HIDDEN,
      Recipient: 'You',
    },
  },
];

export function ParcelViews() {
  const [active, setActive] = useState(1);
  const view = VIEWS[active];

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr] lg:gap-12">
      <div role="group" aria-label="See the parcel as" className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:content-start">
        {VIEWS.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            aria-pressed={index === active}
            onClick={() => setActive(index)}
            className={cn(
              'min-h-[3rem] rounded-md px-4 py-3 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:text-base',
              index === active ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-accent'
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="rounded-lg border-2 border-foreground">
        <p aria-live="polite" className="border-b-2 border-foreground p-4 font-semibold sm:px-6">
          {view.note}
        </p>
        <dl className="grid sm:grid-cols-2">
          {Object.entries(view.facts).map(([label, value]) => (
            <div
              key={label}
              className="border-b px-4 py-3.5 last:border-b-0 sm:px-6 sm:odd:border-r sm:last:col-span-2 sm:last:border-r-0"
            >
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 flex h-7 items-center text-lg font-semibold">
                {value ?? (
                  <span className="h-5 w-40 rounded-sm bg-foreground">
                    <span className="sr-only">Hidden</span>
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
