import 'server-only';
import { randomBytes, randomInt } from 'node:crypto';
import { FieldValue, Timestamp, type Transaction } from 'firebase-admin/firestore';
import type { z } from 'zod';
import { quote } from '@/lib/pricing';
import type { actionSchema, DeliveryInput } from '@/lib/schemas';
import type { Delivery, DeliveryState, User } from '@/lib/types';
import { adminDb } from './firebase-admin';
import { HttpError } from './http';

const MAX_CODE_ATTEMPTS = 5;
const CODE_LOCK_MS = 15 * 60 * 1000;
const LOCATION_INTERVAL_MS = 20_000;

/** States in which the driver holds, or is on the way to, the parcel. */
export const ACTIVE: DeliveryState[] = ['assigned', 'picked_up', 'in_transit'];

type Action = z.output<typeof actionSchema>;

const refs = (id: string) => {
  const db = adminDb();
  return {
    delivery: db.doc(`deliveries/${id}`),
    secret: db.doc(`deliverySecrets/${id}`),
    job: db.doc(`jobs/${id}`),
    proof: db.doc(`proofs/${id}`),
  };
};

const historyEntry = (status: DeliveryState, note?: string) => ({
  status,
  timestamp: Timestamp.now(),
  ...(note && { note }),
});

const jobFrom = (delivery: Omit<Delivery, 'id'>) => ({
  sellerName: delivery.sellerName,
  pickup: { area: delivery.pickup.area, state: delivery.pickup.state },
  dropoff: { area: delivery.dropoff.area, state: delivery.dropoff.state },
  itemDetails: delivery.itemDetails,
  fee: delivery.fee,
  feePaidBy: delivery.feePaidBy,
  goodsAmount: delivery.cash.goodsAmount,
  createdAt: delivery.createdAt,
});

export async function createDeliveries(seller: User, inputs: DeliveryInput[]) {
  const batch = adminDb().batch();
  const ids = inputs.map((input) => {
    const id = adminDb().collection('deliveries').doc().id;
    const ref = refs(id);
    // The price always comes from the server, never from the request.
    const price = quote({
      fromState: input.pickupState,
      toState: input.dropoffState,
      weight: input.itemWeight,
      fragile: input.fragile,
      feePaidBy: input.feePaidBy,
      goodsAmount: input.goodsAmount,
    });
    const now = Timestamp.now();
    const delivery = {
      sellerId: seller.uid,
      sellerName: seller.name,
      sellerPhone: seller.phone,
      recipientName: input.recipientName,
      recipientPhone: input.recipientPhone,
      pickup: { address: input.pickupAddress, area: input.pickupArea, state: input.pickupState },
      dropoff: { address: input.dropoffAddress, area: input.dropoffArea, state: input.dropoffState },
      itemDetails: {
        name: input.itemName,
        size: input.itemSize,
        weight: input.itemWeight,
        fragile: input.fragile,
      },
      fee: price.fee,
      feePaidBy: input.feePaidBy,
      cash: { goodsAmount: input.goodsAmount, amountDue: price.amountDue },
      status: 'pending' as const,
      trackingHistory: [historyEntry('pending')],
      createdAt: now,
      updatedAt: now,
    };
    batch.set(ref.delivery, delivery);
    batch.set(ref.job, jobFrom(delivery as unknown as Omit<Delivery, 'id'>));
    batch.set(ref.secret, {
      sellerId: seller.uid,
      trackingToken: randomBytes(16).toString('hex'),
      code: String(randomInt(0, 1_000_000)).padStart(6, '0'),
      failedAttempts: 0,
    });
    return id;
  });
  await batch.commit();
  return ids;
}

export async function runAction(id: string, user: User, input: Action) {
  if (!/^[A-Za-z0-9]{20}$/.test(id)) throw new HttpError(404, 'Delivery not found');
  const ref = refs(id);

  // A wrong code has to be counted, so it is returned from the transaction
  // rather than thrown: throwing would roll the count back.
  const failure = await adminDb().runTransaction(async (tx) => {
    const snapshot = await tx.get(ref.delivery);
    const delivery = snapshot.data() as Omit<Delivery, 'id'> | undefined;
    if (!delivery) throw new HttpError(404, 'Delivery not found');

    const isSeller = user.role === 'seller' && delivery.sellerId === user.uid;
    const isDriver = user.role === 'driver' && delivery.driverId === user.uid;

    const allow = (permitted: boolean, from?: DeliveryState[]) => {
      if (!permitted) throw new HttpError(403, 'You cannot do this on this delivery');
      if (from && !from.includes(delivery.status)) {
        throw new HttpError(409, `This delivery is already ${delivery.status.replace('_', ' ')}`);
      }
    };
    const move = (status: DeliveryState, changes: object = {}, note?: string) =>
      tx.update(ref.delivery, {
        status,
        trackingHistory: FieldValue.arrayUnion(historyEntry(status, note)),
        updatedAt: Timestamp.now(),
        ...changes,
      });
    const stopTracking = {
      currentLocation: FieldValue.delete(),
      locationUpdatedAt: FieldValue.delete(),
    };

    switch (input.action) {
      case 'accept': {
        if (user.role !== 'driver') throw new HttpError(403, 'Only drivers can accept deliveries');
        // Read again inside the transaction, in case an admin just removed it.
        const driver = (await tx.get(adminDb().doc(`users/${user.uid}`))).data() as User;
        if (!driver.verified) throw new HttpError(403, 'Your account has not been verified yet');
        if (delivery.status !== 'pending') {
          throw new HttpError(409, 'Another driver has already taken this delivery');
        }
        move('assigned', { driverId: user.uid, driverName: user.name, driverPhone: user.phone });
        tx.delete(ref.job);
        return;
      }

      case 'release':
        allow(isDriver, ['assigned']);
        move('pending', {
          driverId: FieldValue.delete(),
          driverName: FieldValue.delete(),
          driverPhone: FieldValue.delete(),
          ...stopTracking,
        });
        tx.set(ref.job, jobFrom(delivery));
        return;

      case 'pick_up':
        allow(isDriver, ['assigned']);
        move('picked_up');
        return;

      case 'start':
        allow(isDriver, ['picked_up']);
        move('in_transit');
        return;

      case 'complete':
        allow(isDriver, ['in_transit']);
        return complete(tx, ref, delivery, input, () =>
          move('delivered', {
            deliveredAt: Timestamp.now(),
            hasProof: Boolean(input.proof),
            ...(delivery.cash.amountDue > 0 && {
              'cash.amountCollected': delivery.cash.amountDue,
              'cash.collectedAt': Timestamp.now(),
            }),
            ...stopTracking,
          })
        );

      case 'fail':
        allow(isDriver, ['picked_up', 'in_transit']);
        move('failed', stopTracking, input.reason);
        return;

      case 'confirm_return':
        // Only the seller can say the parcel came back.
        allow(isSeller, ['failed']);
        move('returned');
        return;

      case 'cancel':
        allow(isSeller, ['pending', 'assigned']);
        move('cancelled', stopTracking);
        tx.delete(ref.job);
        return;

      case 'remit':
        allow(isDriver, ['delivered']);
        if (!delivery.cash.goodsAmount) throw new HttpError(409, 'There is no money to hand over');
        if (delivery.cash.remittedAt) throw new HttpError(409, 'Already marked as handed over');
        tx.update(ref.delivery, { 'cash.remittedAt': Timestamp.now(), updatedAt: Timestamp.now() });
        return;

      case 'confirm_remittance':
        allow(isSeller, ['delivered']);
        if (!delivery.cash.goodsAmount) throw new HttpError(409, 'There is no money to receive');
        if (delivery.cash.confirmedAt) throw new HttpError(409, 'Already confirmed');
        tx.update(ref.delivery, { 'cash.confirmedAt': Timestamp.now(), updatedAt: Timestamp.now() });
        return;

      case 'dispute':
        allow(isSeller || isDriver);
        if (!delivery.driverId) throw new HttpError(409, 'No driver has accepted this delivery yet');
        if (delivery.dispute?.open) throw new HttpError(409, 'A dispute is already open');
        tx.update(ref.delivery, {
          dispute: {
            open: true,
            reason: input.reason,
            openedBy: isSeller ? 'seller' : 'driver',
            openedAt: Timestamp.now(),
          },
          updatedAt: Timestamp.now(),
        });
        return;

      case 'resolve_dispute':
        allow(user.role === 'admin');
        if (!delivery.dispute?.open) throw new HttpError(409, 'There is no open dispute');
        tx.update(ref.delivery, {
          'dispute.open': false,
          'dispute.resolution': input.resolution,
          'dispute.resolvedAt': Timestamp.now(),
          updatedAt: Timestamp.now(),
        });
        return;
    }
  });

  if (failure) throw new HttpError(failure.status, failure.message);
}

async function complete(
  tx: Transaction,
  ref: ReturnType<typeof refs>,
  delivery: Omit<Delivery, 'id'>,
  input: Extract<Action, { action: 'complete' }>,
  markDelivered: () => void
) {
  if (delivery.cash.amountDue > 0 && !input.cashConfirmed) {
    throw new HttpError(400, 'Confirm that you collected the cash first');
  }

  const secret = (await tx.get(ref.secret)).data()!;
  const locked = secret.lockedUntil?.toMillis() > Date.now();
  if (locked) {
    return { status: 429, message: 'Too many wrong codes. Try again in 15 minutes' };
  }

  if (input.code !== secret.code) {
    const failedAttempts = secret.failedAttempts + 1;
    const lock = failedAttempts >= MAX_CODE_ATTEMPTS;
    tx.update(ref.secret, {
      failedAttempts: lock ? 0 : failedAttempts,
      lockedUntil: lock ? Timestamp.fromMillis(Date.now() + CODE_LOCK_MS) : null,
    });
    return { status: 400, message: 'That code is not right. Ask the recipient to check it' };
  }

  if (input.proof) {
    tx.set(ref.proof, {
      ...input.proof,
      sellerId: delivery.sellerId,
      driverId: delivery.driverId,
      createdAt: Timestamp.now(),
    });
  }
  markDelivered();
}

/** Stores the driver's position on their active deliveries, at most every 20 seconds each. */
export async function saveLocation(driver: User, location: { lat: number; lng: number }) {
  const db = adminDb();
  const snapshot = await db.collection('deliveries').where('driverId', '==', driver.uid)
    .where('status', 'in', ACTIVE).get();
  let updated = 0;
  await Promise.all(
    snapshot.docs.map((doc) =>
      db.runTransaction(async (tx) => {
        // Re-read, so a late update cannot bring back the position of a finished delivery.
        const data = (await tx.get(doc.ref)).data() as Delivery;
        const last = data.locationUpdatedAt?.toMillis() ?? 0;
        if (!ACTIVE.includes(data.status) || data.driverId !== driver.uid) return;
        if (Date.now() - last < LOCATION_INTERVAL_MS) return;
        tx.update(doc.ref, { currentLocation: location, locationUpdatedAt: Timestamp.now() });
        updated++;
      })
    )
  );
  return updated;
}
