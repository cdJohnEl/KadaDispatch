'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Check, Clock, MapPin, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <h1 className="text-2xl font-bold">We could not open this delivery</h1>
            <p className="text-muted-foreground">
              {error}. Check the link with the seller who sent it to you.
            </p>
            <Button onClick={load}>Try again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { status, history, driver, location, code } = tracking;
  const currentStep = STEPS.indexOf(status);
  const finished = status === 'delivered' || currentStep === -1;

  return (
    <main className="container mx-auto px-4 py-8 max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <h1>Track Your Delivery</h1>
            <Badge variant="outline">#{tracking.reference}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xl font-semibold">{STATUS_LABELS[status]}</p>
          <p className="text-muted-foreground">
            {tracking.from} to {tracking.to}
          </p>
          {error && <p className="text-sm text-red-700">Could not refresh. Showing the last update.</p>}
        </CardContent>
      </Card>

      {code && (
        <Card className="border-green-300 bg-green-50">
          <CardContent className="p-6 text-center space-y-1">
            <p className="font-medium">Your delivery code</p>
            <p className="font-mono text-4xl font-bold tracking-widest">{code}</p>
            <p className="text-sm text-muted-foreground">
              Give this to the driver only when you have the parcel in your hands.
            </p>
          </CardContent>
        </Card>
      )}

      {!finished && tracking.amountDue > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4 text-yellow-900">
            <p className="font-medium">Have {naira(tracking.amountDue)} in cash ready for the driver.</p>
            <p className="text-sm">This is everything you need to pay at the door.</p>
          </CardContent>
        </Card>
      )}

      {currentStep >= 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4">
              {STEPS.map((step, index) => {
                const done = index <= currentStep;
                // A delivery can be given back and accepted again, so show the latest time.
                const entry = done ? history.findLast((item) => item.status === step) : undefined;
                return (
                  <li key={step} className="flex items-center gap-4">
                    <div
                      className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                        done ? 'bg-primary border-primary text-primary-foreground' : 'border-muted'
                      }`}
                    >
                      {done ? <Check className="h-5 w-5" /> : <Clock className="h-5 w-5 text-muted-foreground" />}
                    </div>
                    <div>
                      <p className={index === currentStep ? 'font-semibold' : ''}>{STATUS_LABELS[step]}</p>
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
          </CardContent>
        </Card>
      )}

      {driver && (
        <Card>
          <CardHeader>
            <CardTitle>Driver</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-medium">{driver.name}</p>
              <Button asChild variant="outline" size="sm">
                <a href={telUrl(driver.phone)}>
                  <Phone className="h-4 w-4 mr-2" />
                  Call Driver
                </a>
              </Button>
            </div>
            {location && (
              <a
                className="flex items-center gap-2 text-sm text-primary underline"
                href={`https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                <MapPin className="h-4 w-4" />
                Last seen {formatDistanceToNow(new Date(location.at))} ago. Open map
              </a>
            )}
          </CardContent>
        </Card>
      )}

      {tracking.canRate && <FeedbackForm token={token} />}
    </main>
  );
}
