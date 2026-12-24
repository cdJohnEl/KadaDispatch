'use client';

import { useState } from 'react';
import { Navigation, Phone } from 'lucide-react';
import { ActionButton } from '@/components/delivery/ActionButton';
import { EmptyState, PageTitle } from '@/components/delivery/AppShell';
import { StatsLoading } from '@/components/delivery/Stats';
import { Addresses } from '@/components/delivery/Addresses';
import { DisputeNotice } from '@/components/delivery/DisputeNotice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useDeliveries } from '@/hooks/useDeliveries';
import { useGeolocation } from '@/hooks/useGeolocation';
import { sendLocation } from '@/lib/api';
import { fullAddress, mapsUrl, naira, STATUS_COLORS, STATUS_LABELS, telUrl } from '@/lib/format';
import type { Delivery } from '@/lib/types';
import { CompleteDelivery } from './CompleteDelivery';

const MOVING = ['assigned', 'picked_up', 'in_transit'];

const reportLocation = (position: { lat: number; lng: number }) => {
  sendLocation(position).catch((error) => console.error('Error updating location:', error));
};

function Contact({ label, name, phone }: { label: string; name: string; phone: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span>
        {label}: {name}
      </span>
      <Button asChild variant="outline" size="sm">
        <a href={telUrl(phone)}>
          <Phone className="h-4 w-4 mr-2" />
          Call
        </a>
      </Button>
    </div>
  );
}

function ActiveCard({ delivery, onFinish }: { delivery: Delivery; onFinish: () => void }) {
  const { id, status, cash } = delivery;
  const destination = fullAddress(status === 'assigned' ? delivery.pickup : delivery.dropoff);

  return (
    <Card>
      <CardContent className="space-y-5 !pt-4 sm:!pt-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="mb-1.5 text-xl font-bold">{delivery.itemDetails.name}</h2>
            <Badge className={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Badge>
          </div>
          <p className="display text-2xl">{naira(delivery.fee)}</p>
        </div>

        <Addresses pickup={fullAddress(delivery.pickup)} dropoff={fullAddress(delivery.dropoff)} />
        <Contact label="Seller" name={delivery.sellerName} phone={delivery.sellerPhone} />
        <Contact label="Recipient" name={delivery.recipientName} phone={delivery.recipientPhone} />

        {MOVING.includes(status) && (
          <div className="space-y-1 rounded-md bg-cash-soft p-4 font-semibold">
            {delivery.feePaidBy === 'seller' && <p>The seller pays you {naira(delivery.fee)} at pickup.</p>}
            {cash.amountDue > 0 && <p>Collect {naira(cash.amountDue)} from the recipient at the door.</p>}
            {cash.goodsAmount > 0 && <p>{naira(cash.goodsAmount)} of that belongs to the seller.</p>}
          </div>
        )}
        {status === 'failed' && (
          <p className="text-sm">Take the parcel back to the seller. They will confirm when they have it.</p>
        )}
        <DisputeNotice dispute={delivery.dispute} />

        <div className="flex flex-wrap gap-2">
          {status === 'assigned' && (
            <ActionButton deliveryId={id} action={() => ({ action: 'pick_up' })} success="Marked as picked up">
              I have the parcel
            </ActionButton>
          )}
          {status === 'picked_up' && (
            <ActionButton deliveryId={id} action={() => ({ action: 'start' })} success="On the way">
              Start journey
            </ActionButton>
          )}
          {status === 'in_transit' && <Button onClick={onFinish}>Deliver parcel</Button>}
          {MOVING.includes(status) && (
            <Button asChild variant="outline">
              <a href={mapsUrl(destination)} target="_blank" rel="noreferrer">
                <Navigation className="h-4 w-4 mr-2" />
                Directions
              </a>
            </Button>
          )}
          {status === 'assigned' && (
            <ActionButton
              variant="outline"
              deliveryId={id}
              action={() => ({ action: 'release' })}
              success="Delivery given back"
              confirm="Give this delivery back so another driver can take it?"
            >
              I can&apos;t do this one
            </ActionButton>
          )}
          {(status === 'picked_up' || status === 'in_transit') && (
            <ActionButton
              variant="outline"
              deliveryId={id}
              action={(reason) => ({ action: 'fail', reason })}
              success="The seller has been told"
              ask="Why could it not be delivered?"
            >
              Could not deliver
            </ActionButton>
          )}
          {!delivery.dispute?.open && (
            <ActionButton
              variant="outline"
              deliveryId={id}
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

function CashToHandOver({ deliveries }: { deliveries: Delivery[] }) {
  if (!deliveries.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cash to hand over</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {deliveries.map((delivery) => (
          <div key={delivery.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 first:border-t-0 first:pt-0">
            <div className="text-sm">
              <div className="font-medium">
                {naira(delivery.cash.goodsAmount)} to {delivery.sellerName}
              </div>
              <div className="text-muted-foreground">{delivery.itemDetails.name}</div>
            </div>
            {delivery.cash.remittedAt ? (
              <span className="text-sm text-muted-foreground">Waiting for the seller to confirm</span>
            ) : (
              <ActionButton
                size="sm"
                deliveryId={delivery.id}
                action={() => ({ action: 'remit' })}
                success="The seller has been asked to confirm"
                confirm={`Have you given ${naira(delivery.cash.goodsAmount)} to ${delivery.sellerName}?`}
              >
                I have handed it over
              </ActionButton>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ActiveDeliveries() {
  const { user } = useAuth();
  const { deliveries, loading, failed } = useDeliveries(user?.uid, 'driver');
  const [finishing, setFinishing] = useState('');

  const active = deliveries.filter((d) => MOVING.includes(d.status) || d.status === 'failed');
  const owed = deliveries.filter(
    (d) => d.status === 'delivered' && d.cash.goodsAmount > 0 && !d.cash.confirmedAt
  );

  const { error: locationError } = useGeolocation({
    enabled: active.some((d) => MOVING.includes(d.status)),
    onUpdate: reportLocation,
  });

  return (
    <>
      <PageTitle>My deliveries</PageTitle>
      {locationError && active.length > 0 && (
        <p className="mb-4 rounded-lg bg-cash-soft p-4 text-sm">
          Your location is not being shared, so the recipient can&apos;t see how close you are.
        </p>
      )}
      <div className="space-y-4">
        {active.map((delivery) =>
          finishing === delivery.id && delivery.status === 'in_transit' ? (
            <CompleteDelivery key={delivery.id} delivery={delivery} onClose={() => setFinishing('')} />
          ) : (
            <ActiveCard key={delivery.id} delivery={delivery} onFinish={() => setFinishing(delivery.id)} />
          )
        )}
        {active.length === 0 &&
          (failed ? (
            <EmptyState title="Your deliveries could not be loaded">Refresh the page to try again.</EmptyState>
          ) : loading ? (
            <StatsLoading />
          ) : (
            <EmptyState title="No deliveries in hand">Accept one from Open jobs and it moves here.</EmptyState>
          ))}
        <CashToHandOver deliveries={owed} />
      </div>
    </>
  );
}
