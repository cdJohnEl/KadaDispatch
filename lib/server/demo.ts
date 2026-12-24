import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import type { DeliveryInput } from '@/lib/schemas';
import type { User } from '@/lib/types';
import { createDeliveries } from './deliveries';
import { adminAuth, adminDb } from './firebase-admin';

const ACCOUNTS = {
  seller: { uid: 'demo-seller', name: 'Ada (demo seller)', phone: '08000000001' },
  driver: {
    uid: 'demo-driver',
    name: 'Tunde (demo driver)',
    phone: '08000000002',
    vehicleInfo: 'Motorcycle',
    verified: true,
    online: true,
  },
} as const;

const sample = {
  pickupState: 'Lagos',
  dropoffState: 'Lagos',
  itemSize: 'small',
  itemWeight: 1,
  fragile: false,
  feePaidBy: 'seller',
  goodsAmount: 0,
  recipientPhone: '08000000003',
} as const;

const SAMPLES: DeliveryInput[] = [
  {
    ...sample,
    pickupAddress: '1 Example Street',
    pickupArea: 'Yaba',
    dropoffAddress: '2 Example Close',
    dropoffArea: 'Ikeja',
    recipientName: 'Sample Recipient One',
    itemName: 'Pair of shoes',
    feePaidBy: 'recipient',
    goodsAmount: 25000,
  },
  {
    ...sample,
    pickupAddress: '1 Example Street',
    pickupArea: 'Yaba',
    dropoffAddress: '3 Example Avenue',
    dropoffArea: 'Ibadan',
    dropoffState: 'Oyo',
    recipientName: 'Sample Recipient Two',
    itemName: 'Ceramic plates',
    itemSize: 'medium',
    itemWeight: 4,
    fragile: true,
  },
];

/** Signs a visitor in to a shared demo account, creating it and some sample jobs if needed. */
export async function demoToken(role: 'seller' | 'driver') {
  const db = adminDb();
  await Promise.all(
    Object.entries(ACCOUNTS).map(async ([accountRole, account]) => {
      const ref = db.doc(`users/${account.uid}`);
      if (!(await ref.get()).exists) {
        await ref.set({ ...account, role: accountRole, email: '', createdAt: Timestamp.now() });
      }
    })
  );

  const pending = await db.collection('deliveries')
    .where('sellerId', '==', ACCOUNTS.seller.uid)
    .where('status', '==', 'pending').limit(1).get();
  if (pending.empty) await createDeliveries({ ...ACCOUNTS.seller, role: 'seller' } as unknown as User, SAMPLES);

  return adminAuth().createCustomToken(ACCOUNTS[role].uid);
}
