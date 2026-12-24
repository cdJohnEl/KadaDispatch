'use client';

import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { naira } from '@/lib/format';
import { quote, STATES, ZONE_LABELS } from '@/lib/pricing';

const WEIGHTS = [1, 2, 5, 10, 20, 50];

/** Uses the same quote() as the seller's form and the server, so the prices cannot drift apart. */
export function PriceCheck() {
  const [from, setFrom] = useState('Lagos');
  const [to, setTo] = useState('Oyo');
  const [weight, setWeight] = useState(1);

  const price = quote({
    fromState: from,
    toState: to,
    weight,
    fragile: false,
    feePaidBy: 'seller',
    goodsAmount: 0,
  });

  const states = STATES.map((state) => <option key={state}>{state}</option>);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-16">
      <div>
        <p aria-live="polite">
          <span className="display block text-[clamp(3.25rem,14vw,6rem)]">{naira(price.fee)}</span>
          <span className="mt-3 block text-lg">{ZONE_LABELS[price.zone]}</span>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="price-from">From</Label>
          <NativeSelect id="price-from" value={from} onChange={(e) => setFrom(e.target.value)}>
            {states}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="price-to">To</Label>
          <NativeSelect id="price-to" value={to} onChange={(e) => setTo(e.target.value)}>
            {states}
          </NativeSelect>
        </div>
        <div className="col-span-2 space-y-2">
          <Label htmlFor="price-weight">Weight</Label>
          <NativeSelect id="price-weight" value={weight} onChange={(e) => setWeight(Number(e.target.value))}>
            {WEIGHTS.map((kg) => (
              <option key={kg} value={kg}>
                {kg} kg
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
    </div>
  );
}
