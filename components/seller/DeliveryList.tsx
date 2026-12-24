'use client';

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { ActionButton } from '@/components/delivery/ActionButton';
import { EmptyState, PageTitle } from '@/components/delivery/AppShell';
import { StatsLoading } from '@/components/delivery/Stats';
import { Addresses } from '@/components/delivery/Addresses';
import { DisputeNotice } from '@/components/delivery/DisputeNotice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useDeliveries } from '@/hooks/useDeliveries';
import { getDeliverySecret, getProof } from '@/lib/firestore';
import { fullAddress, naira, STATUS_COLORS, STATUS_LABELS, telUrl } from '@/lib/format';
import type { Delivery } from '@/lib/types';

// A failed delivery stays active until the seller has the parcel back.
const FINISHED = ['delivered', 'cancelled', 'returned'];

function ShareTracking({ delivery }: { delivery: Delivery }) {
  const [secret, setSecret] = useState<{ link: string; code: string } | null>(null);

  const load = async () => {
    try {
      const { trackingToken, code } = await getDeliverySecret(delivery.id);
      setSecret({ link: `${window.location.origin}/track/${trackingToken}`, code });
    } catch {
      toast.error('Could not load the tracking link. Please try again.');
    }
  };

  if (!secret) {
    return (
      <Button variant="outline" className="w-full" onClick={load}>
        Tracking link and delivery code
      </Button>
    );
  }

  const message = `Hello ${delivery.recipientName}, follow your delivery of ${delivery.itemDetails.name} here: ${secret.link}`;
  return (
    <div className="space-y-3 rounded-md bg-secondary p-4 text-sm">
      <p>
        Delivery code <span className="display mt-1 block text-3xl tracking-[0.08em]">{secret.code}</span>
      </p>
      <p className="text-muted-foreground">
        The recipient gives this to the driver at the door, and also sees it on the tracking page once
        the parcel is picked up. Never give it, or the link, to the driver.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
            Share on WhatsApp
          </a>
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            navigator.clipboard.writeText(secret.link).then(
              () => toast.success('Link copied'),
              () => toast.error('Could not copy the link')
            )
          }
        >
          Copy link
        </Button>
        <Button asChild size="sm" variant="outline">
          <a href={secret.link} target="_blank" rel="noreferrer">
            Open
          </a>
        </Button>
      </div>
    </div>
  );
}

function Proof({ deliveryId }: { deliveryId: string }) {
  const [image, setImage] = useState<string | null>(null);
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element -- a data URL, nothing to optimize
    return <img src={image} alt="Proof of delivery" className="max-h-64 rounded border" />;
  }
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() =>
        getProof(deliveryId).then(
          (proof) => (proof ? setImage(proof.dataUrl) : toast.error('No proof was saved')),
          () => toast.error('Could not load the proof')
        )
      }
    >
      View proof of delivery
    </Button>
  );
}

function CashStatus({ delivery }: { delivery: Delivery }) {
  const { cash, status, id } = delivery;
  if (!cash.goodsAmount) return null;
  const amount = naira(cash.goodsAmount);
  if (status !== 'delivered') {
    if (FINISHED.includes(status) || status === 'failed') return null;
    return <p className="text-sm">The driver will collect {amount} for your goods.</p>;
  }
  if (cash.confirmedAt) return <p className="text-sm font-semibold text-success">You received {amount} for your goods.</p>;
  return (
    <div className="space-y-2 rounded-md bg-cash-soft p-4 text-sm">
      <p>
        {cash.remittedAt
          ? `The driver says they have given you ${amount}.`
          : `The driver collected ${amount} and still has to give it to you.`}
      </p>
      <ActionButton
        size="sm"
        deliveryId={id}
        action={() => ({ action: 'confirm_remittance' })}
        success="Payment confirmed"
        confirm={`Only confirm if you have received ${amount}.`}
      >
        I have received it
      </ActionButton>
    </div>
  );
}

function DeliveryCard({ delivery }: { delivery: Delivery }) {
  const { status } = delivery;
  const failure = delivery.trackingHistory.find((entry) => entry.status === 'failed');

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start gap-2">
          <CardTitle className="text-lg">{delivery.itemDetails.name}</CardTitle>
          <Badge className={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Addresses pickup={fullAddress(delivery.pickup)} dropoff={fullAddress(delivery.dropoff)} />
        <p className="text-sm">
          For {delivery.recipientName}, {delivery.recipientPhone}
        </p>

        {delivery.driverName && (
          <div className="flex items-center justify-between gap-3 rounded-md bg-secondary p-3">
            <div>
              <div className="font-medium">Driver: {delivery.driverName}</div>
              <div className="text-sm text-muted-foreground">{delivery.driverPhone}</div>
            </div>
            <Button asChild variant="outline" size="sm">
              <a href={telUrl(delivery.driverPhone!)}>Call driver</a>
            </Button>
          </div>
        )}

        {failure?.note && <p className="text-sm text-destructive">Reason: {failure.note}</p>}
        <CashStatus delivery={delivery} />
        <DisputeNotice dispute={delivery.dispute} />
        {delivery.feedback && (
          <p className="text-sm">
            Rated {delivery.feedback.rating}/5{delivery.feedback.comment && `: ${delivery.feedback.comment}`}
          </p>
        )}
        {delivery.hasProof && <Proof deliveryId={delivery.id} />}

        <div className="flex justify-between items-center">
          <div className="text-sm text-muted-foreground">
            {formatDistanceToNow(delivery.createdAt.toDate())} ago
          </div>
          <div className="text-right">
            <div className="font-bold">{naira(delivery.fee)}</div>
            <div className="text-xs text-muted-foreground">
              paid by {delivery.feePaidBy === 'seller' ? 'you' : 'the recipient'}
            </div>
          </div>
        </div>

        {!FINISHED.includes(status) && status !== 'failed' && <ShareTracking delivery={delivery} />}

        <div className="flex flex-wrap gap-2">
          {status === 'failed' && (
            <ActionButton
              deliveryId={delivery.id}
              action={() => ({ action: 'confirm_return' })}
              success="Return confirmed"
              confirm="Only confirm if you have the parcel back."
            >
              I have the parcel back
            </ActionButton>
          )}
          {(status === 'pending' || status === 'assigned') && (
            <ActionButton
              variant="outline"
              size="sm"
              deliveryId={delivery.id}
              action={() => ({ action: 'cancel' })}
              success="Delivery cancelled"
              confirm="Cancel this delivery?"
            >
              Cancel delivery
            </ActionButton>
          )}
          {delivery.driverId && !delivery.dispute?.open && (
            <ActionButton
              variant="outline"
              size="sm"
              deliveryId={delivery.id}
              action={(reason) => ({ action: 'dispute', reason })}
              success="Dispute sent to the admin"
              ask="What went wrong?"
            >
              Report a problem
            </ActionButton>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function DeliveryList() {
  const { user } = useAuth();
  const { deliveries, loading, failed } = useDeliveries(user?.uid, 'seller');

  const lists = {
    active: deliveries.filter((d) => !FINISHED.includes(d.status)),
    history: deliveries.filter((d) => FINISHED.includes(d.status)),
  };

  const content = (list: Delivery[], empty: string, hint: string) => {
    if (list.length) {
      return (
        <div className="space-y-4">
          {list.map((delivery) => (
            <DeliveryCard key={delivery.id} delivery={delivery} />
          ))}
        </div>
      );
    }
    if (failed) {
      return <EmptyState title="Your deliveries could not be loaded">Refresh the page to try again.</EmptyState>;
    }
    return loading ? <StatsLoading /> : <EmptyState title={empty}>{hint}</EmptyState>;
  };

  return (
    <>
      <PageTitle>Your deliveries</PageTitle>
      <Tabs defaultValue="active">
        <TabsList className="grid w-full grid-cols-2 bg-accent">
          <TabsTrigger value="active">Active ({lists.active.length})</TabsTrigger>
          <TabsTrigger value="history">Finished ({lists.history.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="mt-4">
          {content(lists.active, 'No active deliveries', 'Choose New to post one, or upload several from a CSV file.')}
        </TabsContent>
        <TabsContent value="history" className="mt-4">
          {content(lists.history, 'No finished deliveries', 'Delivered, cancelled and returned parcels move here.')}
        </TabsContent>
      </Tabs>
    </>
  );
}
