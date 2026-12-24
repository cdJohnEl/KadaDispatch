import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import type { Delivery, PublicTracking } from '@/lib/types';
import { ACTIVE } from './deliveries';
import { adminDb } from './firebase-admin';
import { HttpError } from './http';

async function findByToken(token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) throw new HttpError(404, 'Tracking link not found');
  const secrets = await adminDb()
    .collection('deliverySecrets')
    .where('trackingToken', '==', token)
    .limit(1)
    .get();
  if (secrets.empty) throw new HttpError(404, 'Tracking link not found');
  return { ref: adminDb().doc(`deliveries/${secrets.docs[0].id}`), code: secrets.docs[0].get('code') as string };
}

/** Everything here is visible to anyone with the link, so street addresses are left out. */
export async function getTracking(token: string): Promise<PublicTracking> {
  const { ref, code } = await findByToken(token);
  const delivery = (await ref.get()).data() as Delivery;
  const active = ACTIVE.includes(delivery.status);
  const onTheWay = delivery.status === 'picked_up' || delivery.status === 'in_transit';
  return {
    reference: ref.id.slice(0, 8).toUpperCase(),
    status: delivery.status,
    history: delivery.trackingHistory.map((entry) => ({
      status: entry.status,
      at: entry.timestamp.toDate().toISOString(),
    })),
    from: `${delivery.pickup.area}, ${delivery.pickup.state}`,
    to: `${delivery.dropoff.area}, ${delivery.dropoff.state}`,
    driver: active ? { name: delivery.driverName!, phone: delivery.driverPhone! } : null,
    location:
      onTheWay && delivery.currentLocation
        ? { ...delivery.currentLocation, at: delivery.locationUpdatedAt!.toDate().toISOString() }
        : null,
    amountDue: delivery.cash.amountDue,
    code: onTheWay ? code : null,
    canRate: delivery.status === 'delivered' && !delivery.feedback,
  };
}

export async function addFeedback(token: string, feedback: { rating: number; comment: string }) {
  const { ref } = await findByToken(token);
  await adminDb().runTransaction(async (tx) => {
    const delivery = (await tx.get(ref)).data() as Delivery;
    if (delivery.status !== 'delivered') throw new HttpError(409, 'You can rate this once it is delivered');
    if (delivery.feedback) throw new HttpError(409, 'This delivery has already been rated');
    tx.update(ref, { feedback: { ...feedback, timestamp: Timestamp.now() } });
  });
}
