'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Check, MapPin, Phone } from 'lucide-react';
import { LabelPage } from '@/components/brand/LabelPage';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { fetchTracking } from '@/lib/api';
import { errorMessage, naira, STATUS_LABELS, telUrl } from '@/lib/format';
import type { DeliveryState, PublicTracking } from '@/lib/types';
import { FeedbackForm } from './FeedbackForm';

const STEPS: DeliveryState[] = ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered'];
const REFRESH_MS = 30_000;

export function TrackingPage({ token }: { token: string }) {
  const [tracking, setTracking] = useState<PublicTracking | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      fetchTracking(token).then(
        (data) => {
          setTracking(data);
          setError(null);
        },
        (err) => setError(errorMessage(err))
      ),
    [token]
  );

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  if (!tracking) {
    if (!error) return <LoadingSpinner />;
    return (
      <LabelPage title="We could not open this delivery">
        <p>{error}. Check the link with the seller who sent it to you.</p>
        <Button onClick={load}>Try again</Button>
      </LabelPage>
    );
  }

  const { status, history, driver, location, code } = tracking;
  const currentStep = STEPS.indexOf(status);
  const finished = status === 'delivered' || currentStep === -1;

  return (
    <div className="min-h-[100dvh] bg-secondary">
      <header className="bg-background">
        <div aria-hidden="true" className="weave-strip" />
        <div className="mx-auto flex h-16 max-w-xl items-center justify-between px-4">
          <Logo />
          <span className="text-sm text-muted-foreground">#{tracking.reference}</span>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 pb-16 pt-8">
        <div className="pb-4">
          <h1 className="display text-4xl sm:text-5xl">{STATUS_LABELS[status]}</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Your parcel from {tracking.from} to {tracking.to}
          </p>
          {error && (
            <p className="mt-2 text-sm text-destructive">Could not refresh. Showing the last update.</p>
          )}
        </div>

        {code && (
          <section className="rounded-lg bg-primary p-6 text-primary-foreground">
            <h2 className="font-semibold">Your delivery code</h2>
            <p className="display mt-3 text-[clamp(2.75rem,14vw,4.5rem)] tracking-[0.06em]">{code}</p>
            <p className="mt-3">Give this to the driver only when you have the parcel in your hands.</p>
          </section>
        )}

        {!finished && tracking.amountDue > 0 && (
          <section className="rounded-lg bg-cash-soft p-6">
            <h2 className="text-lg font-bold">Have {naira(tracking.amountDue)} in cash ready for the driver</h2>
            <p className="mt-1">This is everything you need to pay at the door.</p>
          </section>
        )}

        {driver && (
          <section className="rounded-lg border bg-background p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm text-muted-foreground">Your driver</h2>
                <p className="text-lg font-bold">{driver.name}</p>
              </div>
              <Button asChild variant="outline">
                <a href={telUrl(driver.phone)}>
                  <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
                  Call driver
                </a>
              </Button>
            </div>
            {location && (
              <a
                className="mt-4 flex min-h-[2.75rem] items-center gap-2 font-semibold text-primary underline underline-offset-4"
                href={`https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                <MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
                Last seen {formatDistanceToNow(new Date(location.at))} ago. Open map
              </a>
            )}
          </section>
        )}

        {currentStep >= 0 && (
          <section className="rounded-lg border bg-background p-6">
            <h2 className="text-lg font-bold">Progress</h2>
            <ol className="mt-5">
              {STEPS.map((step, index) => {
                const done = index <= currentStep;
                // A delivery can be given back and accepted again, so show the latest time.
                const entry = done ? history.findLast((item) => item.status === step) : undefined;
                return (
                  <li
                    key={step}
                    aria-current={index === currentStep ? 'step' : undefined}
                    className="relative flex min-h-[4rem] gap-4 last:min-h-0"
                  >
                    {index < STEPS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-3 top-0 h-full w-1.5 ${index < currentStep ? 'bg-primary' : 'bg-accent'}`}
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`relative flex h-[1.875rem] w-[1.875rem] shrink-0 items-center justify-center rounded ${
                        done ? 'bg-primary text-primary-foreground' : 'bg-accent'
                      }`}
                    >
                      {done && <Check className="h-4 w-4" />}
                    </span>
                    <div className="pt-0.5">
                      <p className={index === currentStep ? 'font-bold' : done ? '' : 'text-muted-foreground'}>
                        {STATUS_LABELS[step]}
                      </p>
                      {entry && (
                        <p className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(entry.at))} ago
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {tracking.canRate && <FeedbackForm token={token} />}
      </main>
    </div>
  );
}
