import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Analytics, Delivery, DeliverySecret, DriverEarnings, Job } from './types';

// Reads only. Anything that changes a delivery goes through lib/api.ts.

// Sorted by the caller: adding orderBy here would need a composite index.
const deliveriesOf = (userId: string, role: 'seller' | 'driver') =>
  query(
    collection(db, 'deliveries'),
    where(role === 'seller' ? 'sellerId' : 'driverId', '==', userId)
  );

export const listenToDeliveries = (
  userId: string,
  role: 'seller' | 'driver',
  onChange: (deliveries: Delivery[]) => void,
  onError: () => void
) =>
  onSnapshot(
    deliveriesOf(userId, role),
    (snapshot) =>
      onChange(
        snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }) as Delivery)
          .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
      ),
    (error) => {
      console.error('Error listening to deliveries:', error);
      onError();
    }
  );

export const listenToJobs = (onChange: (jobs: Job[]) => void, onError: () => void) =>
  onSnapshot(
    query(collection(db, 'jobs'), orderBy('createdAt', 'desc')),
    (snapshot) => onChange(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as Job)),
    (error) => {
      console.error('Error listening to jobs:', error);
      onError();
    }
  );

export const getDeliverySecret = async (id: string) =>
  (await getDoc(doc(db, 'deliverySecrets', id))).data() as DeliverySecret;

export const getProof = async (id: string) =>
  (await getDoc(doc(db, 'proofs', id))).data() as { type: 'signature' | 'photo'; dataUrl: string } | undefined;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Goods money collected at the door that the seller has not confirmed receiving. */
export const unsettledCash = (deliveries: Delivery[]) =>
  sum(
    deliveries
      .filter((d) => d.status === 'delivered' && !d.cash.confirmedAt)
      .map((d) => d.cash.goodsAmount)
  );

export async function getSellerAnalytics(sellerId: string): Promise<Analytics> {
  const snapshot = await getDocs(deliveriesOf(sellerId, 'seller'));
  const deliveries = snapshot.docs.map((d) => d.data() as Delivery);
  const delivered = deliveries.filter((d) => d.status === 'delivered');
  const unsuccessful = deliveries.filter((d) => ['cancelled', 'failed', 'returned'].includes(d.status));
  const ratings = delivered.flatMap((d) => (d.feedback ? [d.feedback.rating] : []));

  return {
    totalDeliveries: deliveries.length,
    totalFees: sum(delivered.map((d) => d.fee)),
    completedDeliveries: delivered.length,
    activeDeliveries: deliveries.length - delivered.length - unsuccessful.length,
    unsuccessfulDeliveries: unsuccessful.length,
    averageRating: ratings.length ? sum(ratings) / ratings.length : 0,
    cashOwed: unsettledCash(deliveries),
  };
}

export async function getDriverEarnings(driverId: string): Promise<DriverEarnings> {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const snapshot = await getDocs(deliveriesOf(driverId, 'driver'));
  const delivered = snapshot.docs
    .map((d) => d.data() as Delivery)
    .filter((d) => d.status === 'delivered');
  const since = (start: Date) =>
    sum(delivered.filter((d) => d.deliveredAt!.toDate() >= start).map((d) => d.fee));
  const paidBy = (payer: Delivery['feePaidBy']) =>
    sum(delivered.filter((d) => d.feePaidBy === payer).map((d) => d.fee));

  return {
    daily: since(startOfDay),
    weekly: since(startOfWeek),
    monthly: since(startOfMonth),
    total: sum(delivered.map((d) => d.fee)),
    fromSellers: paidBy('seller'),
    fromRecipients: paidBy('recipient'),
  };
}
