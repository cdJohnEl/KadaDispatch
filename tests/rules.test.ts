import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(':');
  env = await initializeTestEnvironment({
    projectId: 'demo-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host, port: Number(port) },
  });
});
afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const user = (uid: string, data: object) => setDoc(doc(db, 'users', uid), { uid, online: false, ...data });
    await user('seller', { role: 'seller', phone: '0800' });
    await user('stranger', { role: 'seller' });
    await user('driver', { role: 'driver', verified: true });
    await user('newdriver', { role: 'driver', verified: false });
    await user('admin', { role: 'admin' });
    const parties = { sellerId: 'seller', driverId: 'driver' };
    await setDoc(doc(db, 'deliveries/d1'), { ...parties, fee: 1500, status: 'in_transit' });
    await setDoc(doc(db, 'proofs/d1'), parties);
    await setDoc(doc(db, 'deliverySecrets/d1'), { sellerId: 'seller', code: '123456' });
    await setDoc(doc(db, 'jobs/d2'), { fee: 1500 });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();
const signedOut = () => env.unauthenticatedContext().firestore();

describe('attacks from the audit are blocked', () => {
  test('signing up as an admin', () =>
    assertFails(setDoc(doc(as('mallory'), 'users/mallory'), { uid: 'mallory', role: 'admin' })));
  test('promoting yourself to admin', () =>
    assertFails(updateDoc(doc(as('seller'), 'users/seller'), { role: 'admin' })));
  test('verifying yourself', () =>
    assertFails(updateDoc(doc(as('newdriver'), 'users/newdriver'), { verified: true })));
  test('verifying yourself while going online', () =>
    assertFails(updateDoc(doc(as('newdriver'), 'users/newdriver'), { online: true, verified: true })));
  test('writing a wallet', () =>
    assertFails(setDoc(doc(as('driver'), 'wallets/driver'), { balance: 10_000_000 })));
  test('listing every user', () => assertFails(getDocs(collection(as('stranger'), 'users'))));
  test('reading another user', () => assertFails(getDoc(doc(as('stranger'), 'users/seller'))));
  test('listing every delivery', () => assertFails(getDocs(collection(as('stranger'), 'deliveries'))));
  test('reading a delivery you are not part of', () =>
    assertFails(getDoc(doc(as('stranger'), 'deliveries/d1'))));
  test('writing in a chat', () =>
    assertFails(addDoc(collection(as('stranger'), 'deliveries/d1/chat'), { message: 'x' })));

  for (const uid of ['stranger', 'seller', 'driver']) {
    test(`${uid} changing the fee, driver or status directly`, async () => {
      const ref = doc(as(uid), 'deliveries/d1');
      await assertFails(updateDoc(ref, { fee: 1 }));
      await assertFails(updateDoc(ref, { driverId: uid }));
      await assertFails(updateDoc(ref, { status: 'delivered' }));
      await assertFails(deleteDoc(ref));
    });
  }
  test('creating a delivery directly', () =>
    assertFails(addDoc(collection(as('stranger'), 'deliveries'), { sellerId: 'seller', fee: -5 })));
});

describe('the delivery code stays away from drivers', () => {
  test('driver cannot read it', () => assertFails(getDoc(doc(as('driver'), 'deliverySecrets/d1'))));
  test('seller can', () => assertSucceeds(getDoc(doc(as('seller'), 'deliverySecrets/d1'))));
  test('signed-out visitors cannot', () => assertFails(getDoc(doc(signedOut(), 'deliverySecrets/d1'))));
});

describe('normal use still works', () => {
  test('seller and driver list their own deliveries', async () => {
    for (const [uid, field] of [['seller', 'sellerId'], ['driver', 'driverId']]) {
      await assertSucceeds(getDocs(query(collection(as(uid), 'deliveries'), where(field, '==', uid))));
      await assertSucceeds(getDoc(doc(as(uid), 'proofs/d1')));
    }
  });
  test('driver goes online', () => assertSucceeds(updateDoc(doc(as('driver'), 'users/driver'), { online: true })));
  test('only verified drivers see the job board', async () => {
    await assertSucceeds(getDocs(collection(as('driver'), 'jobs')));
    await assertFails(getDocs(collection(as('newdriver'), 'jobs')));
    await assertFails(getDocs(collection(as('seller'), 'jobs')));
  });
  test('admin lists users and deliveries', async () => {
    await assertSucceeds(getDocs(collection(as('admin'), 'users')));
    await assertSucceeds(getDocs(collection(as('admin'), 'deliveries')));
  });
});
