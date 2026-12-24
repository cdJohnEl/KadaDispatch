'use client';

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { naira } from '@/lib/format';
import { cn } from '@/lib/utils';

const LENGTH = 6;
const FIRST_CODE = '407219';
const CASH = 25000;

const newCode = () => String(Math.floor(100000 + Math.random() * 900000));

/** The moment the product is about, for a visitor to try. Nothing here touches the server. */
export function HandoverDemo() {
  const [code, setCode] = useState(FIRST_CODE);
  const [typed, setTyped] = useState('');
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => () => clearInterval(timer.current), []);

  const delivered = typed === code;
  const wrong = typed.length === LENGTH && !delivered;

  const sayCode = () => {
    clearInterval(timer.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setTyped(code);
    let count = 0;
    setTyped('');
    timer.current = setInterval(() => {
      count += 1;
      setTyped(code.slice(0, count));
      if (count === LENGTH) clearInterval(timer.current);
    }, 170);
  };

  const type = (value: string) => {
    clearInterval(timer.current);
    setTyped(value.replace(/\D/g, '').slice(0, LENGTH));
  };

  const reset = () => {
    setTyped('');
    setCode(newCode());
  };

  return (
    <div className="overflow-hidden rounded-lg bg-background">
      <div className="bg-primary p-5 text-primary-foreground sm:p-6">
        <p className="text-sm font-semibold">On your customer&apos;s phone</p>
        <p className="display mt-3 text-[clamp(2.25rem,11vw,3.25rem)] tracking-[0.06em]">{code}</p>
        <p className="mt-2 text-sm">Give this to the driver when the parcel is in your hands.</p>
      </div>

      <div className="p-5 sm:p-6">
        <label htmlFor="demo-code" className="text-sm font-semibold">
          On the driver&apos;s phone
        </label>
        <div className="relative mt-3 rounded-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-4">
          <div aria-hidden="true" className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {Array.from({ length: LENGTH }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'display flex h-14 items-center justify-center rounded border-2 text-2xl transition-colors',
                  delivered
                    ? 'border-success bg-success-soft text-success'
                    : wrong
                      ? 'border-destructive bg-problem text-destructive'
                      : typed[i]
                        ? 'border-primary'
                        : 'border-border'
                )}
              >
                {typed[i]}
              </span>
            ))}
          </div>
          <input
            id="demo-code"
            inputMode="numeric"
            autoComplete="off"
            value={typed}
            readOnly={delivered}
            onChange={(e) => type(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-text opacity-0"
          />
        </div>

        <div role="status" className="mt-4 min-h-[4.5rem] text-sm">
          {delivered ? (
            <>
              <p className="flex items-center gap-2 text-lg font-bold text-success">
                <Check className="h-5 w-5" aria-hidden="true" />
                Delivered
              </p>
              <p className="mt-1 text-muted-foreground">
                {naira(CASH)} collected at the door is now on record as owed to the seller.
              </p>
            </>
          ) : wrong ? (
            <>
              <p className="text-lg font-bold text-destructive">Wrong code</p>
              <p className="mt-1 text-muted-foreground">
                Still not delivered. After five wrong tries the driver has to wait 15 minutes.
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold">Not delivered yet</p>
              <p className="mt-1 text-muted-foreground">
                The driver cannot see the code, and has to ask your customer for it.
              </p>
            </>
          )}
        </div>

        <Button
          variant={delivered ? 'outline' : 'default'}
          className="mt-4 w-full"
          onClick={delivered ? reset : sayCode}
        >
          {delivered ? 'Start again' : 'Say the code'}
        </Button>
      </div>
    </div>
  );
}
