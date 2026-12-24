import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { POST as demo } from '@/app/api/demo/route';
import { POST as act } from '@/app/api/deliveries/[id]/route';
import { POST as bulk } from '@/app/api/deliveries/bulk/route';
import { POST as create } from '@/app/api/deliveries/route';
import { POST as location } from '@/app/api/location/route';
import { POST as profile } from '@/app/api/profile/route';
import { POST as rate } from '@/app/api/track/[token]/feedback/route';
import { GET as track } from '@/app/api/track/[token]/route';
import { POST as verify } from '@/app/api/verify-driver/route';
import { adminDb } from '@/lib/server/firebase-admin';

const PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
const AUTH = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`;

interface Account {
  uid: string;
  token: string;
}

async function account(name: string): Promise<Account> {
  const response = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${name}@example.com`, password: 'password', returnSecureToken: true }),
  });
  const { localId, idToken } = await response.json();
  return { uid: localId, token: idToken };
}

const request = (body?: unknown, who?: Account) =>
  new Request('http://test', {
    method: 'POST',
    headers: who ? { Authorization: `Bearer ${who.token}` } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const read = async (response: Response) => ({ status: response.status, body: await response.json() });
const doAction = async (id: string, who: Account, body: object) =>
  read(await act(request(body, who), { params: Promise.resolve({ id }) }));

const input = {
  pickupAddress: '12 Secret Street',
  pickupArea: 'Yaba',
  pickupState: 'Lagos',
  dropoffAddress: '34 Hidden Close',
  dropoffArea: 'Ikeja',
  dropoffState: 'Lagos',
  recipientName: 'Rec',
  recipientPhone: '08000000003',
  itemName: 'Shoes',
  itemSize: 'small',
  itemWeight: 1,
  fragile: false,
  feePaidBy: 'recipient',
  goodsAmount: 20000,
};

let seller: Account, otherSeller: Account, driver: Account, driver2: Account, admin: Account;

const getDelivery = async (id: string) => (await adminDb().doc(`deliveries/${id}`).get()).data()!;
const getSecret = async (id: string) => (await adminDb().doc(`deliverySecrets/${id}`).get()).data()!;
const jobExists = async (id: string) => (await adminDb().doc(`jobs/${id}`).get()).exists;

async function newDelivery(changes: object = {}) {
  const { status, body } = await read(await create(request({ ...input, ...changes }, seller)));
  expect(status).toBe(200);
  return body.ids[0] as string;
}
async function advance(id: string, ...actions: string[]) {
  for (const action of actions) expect(await doAction(id, driver, { action })).toMatchObject({ status: 200 });
}

beforeAll(async () => {
  await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
  [seller, otherSeller, driver, driver2, admin] = await Promise.all(
    ['seller', 'other', 'driver', 'driver2', 'admin'].map(account)
  );
});

beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
    { method: 'DELETE' }
  );
  const user = (who: Account, data: object) =>
    adminDb().doc(`users/${who.uid}`).set({ uid: who.uid, name: 'Name', phone: '08000000000', ...data });
  await Promise.all([
    user(seller, { role: 'seller' }),
    user(otherSeller, { role: 'seller' }),
    user(driver, { role: 'driver', verified: true }),
    user(driver2, { role: 'driver', verified: true }),
    user(admin, { role: 'admin' }),
  ]);
});

describe('accounts', () => {
  test('nobody can sign up as an admin or as verified, or change role later', async () => {
    const fresh = await account(`fresh${Date.now()}`);
    const details = { name: 'New', phone: '08000000000', vehicleInfo: 'Van' };
    expect((await profile(request({ ...details, role: 'admin' }, fresh))).status).toBe(400);
    expect((await profile(request({ ...details, role: 'driver', verified: true }, fresh))).status).toBe(200);
    expect((await adminDb().doc(`users/${fresh.uid}`).get()).data()).toMatchObject({ role: 'driver', verified: false });
    expect((await profile(request({ ...details, role: 'seller' }, fresh))).status).toBe(409);
  });

  test('only an admin can verify a driver', async () => {
    await adminDb().doc(`users/${driver.uid}`).update({ verified: false });
    const body = { uid: driver.uid, verified: true };
    expect((await verify(request(body, driver))).status).toBe(403);
    expect((await verify(request(body, admin))).status).toBe(200);
    expect((await verify(request({ uid: seller.uid, verified: true }, admin))).status).toBe(404);
  });

  test('requests without a valid login are refused', async () => {
    expect((await create(request(input))).status).toBe(401);
    expect((await create(request(input, { uid: 'x', token: 'forged' }))).status).toBe(401);
  });
});

describe('creating', () => {
  test('the server sets the price and ignores one sent by the browser', async () => {
    const id = await newDelivery({ fee: 1, sellerId: 'someone' });
    expect(await getDelivery(id)).toMatchObject({
      sellerId: seller.uid,
      fee: 1561,
      cash: { goodsAmount: 20000, amountDue: 21561 },
      status: 'pending',
    });
  });

  test('the job board hides addresses and the recipient', async () => {
    const id = await newDelivery();
    const job = JSON.stringify((await adminDb().doc(`jobs/${id}`).get()).data());
    for (const secret of ['Secret Street', 'Hidden Close', input.recipientPhone, 'Rec"']) {
      expect(job).not.toContain(secret);
    }
  });

  test('bulk upload names the bad row and creates nothing', async () => {
    const bad = await read(await bulk(request({ deliveries: [input, { ...input, dropoffState: 'Atlantis' }] }, seller)));
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatch(/^Row 2: Drop-off state/);
    expect((await adminDb().collection('deliveries').get()).size).toBe(0);
    const good = await read(await bulk(request({ deliveries: [input, input] }, seller)));
    expect(good.body.ids).toHaveLength(2);
  });
});

describe('a delivery from start to finish', () => {
  test('happy path with cash', async () => {
    const id = await newDelivery();
    await advance(id, 'accept');
    expect(await jobExists(id)).toBe(false);
    await advance(id, 'pick_up', 'start');
    await location(request({ lat: 6.5, lng: 3.4 }, driver));

    const { code, trackingToken } = await getSecret(id);
    const finish = { action: 'complete', code };
    expect((await doAction(id, driver, finish)).status).toBe(400); // cash not confirmed
    const proof = { type: 'photo', dataUrl: 'data:image/jpeg;base64,AAAA' };
    expect((await doAction(id, driver, { ...finish, cashConfirmed: true, proof })).status).toBe(200);

    const done = await getDelivery(id);
    expect(done).toMatchObject({ status: 'delivered', hasProof: true, cash: { amountCollected: 21561 } });
    expect(done.currentLocation).toBeUndefined();
    expect((await doAction(id, driver, { ...finish, cashConfirmed: true })).status).toBe(409);

    expect((await doAction(id, driver, { action: 'confirm_remittance' })).status).toBe(403);
    expect((await doAction(id, driver, { action: 'remit' })).status).toBe(200);
    expect((await doAction(id, seller, { action: 'confirm_remittance' })).status).toBe(200);

    const params = { params: Promise.resolve({ token: trackingToken }) };
    expect((await rate(request({ rating: 6 }), params)).status).toBe(400);
    expect((await rate(request({ rating: 5 }), params)).status).toBe(200);
    expect((await rate(request({ rating: 1 }), params)).status).toBe(409);
  });

  test('two drivers accepting at once: only one gets it', async () => {
    const id = await newDelivery();
    const results = await Promise.all([driver, driver2].map((who) => doAction(id, who, { action: 'accept' })));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const winner = results[0].status === 200 ? driver : driver2;
    expect((await getDelivery(id)).driverId).toBe(winner.uid);
  });

  test('unverified drivers cannot accept', async () => {
    const id = await newDelivery();
    await adminDb().doc(`users/${driver.uid}`).update({ verified: false });
    expect((await doAction(id, driver, { action: 'accept' })).status).toBe(403);
  });

  test('five wrong codes lock the delivery, even for the right code', async () => {
    const id = await newDelivery({ feePaidBy: 'seller', goodsAmount: 0 });
    await advance(id, 'accept', 'pick_up', 'start');
    const { code } = await getSecret(id);
    const wrong = code === '000000' ? '000001' : '000000';
    for (let i = 0; i < 5; i++) {
      expect((await doAction(id, driver, { action: 'complete', code: wrong })).status).toBe(400);
    }
    expect((await doAction(id, driver, { action: 'complete', code })).status).toBe(429);
    expect((await getDelivery(id)).status).toBe('in_transit');
  });

  test('outsiders and skipped steps are refused', async () => {
    const id = await newDelivery();
    await advance(id, 'accept');
    expect((await doAction(id, driver2, { action: 'pick_up' })).status).toBe(403);
    expect((await doAction(id, otherSeller, { action: 'cancel' })).status).toBe(403);
    expect((await doAction(id, driver, { action: 'start' })).status).toBe(409);
    expect((await doAction('nope', driver, { action: 'accept' })).status).toBe(404);
  });

  test('giving a delivery back puts it on the job board again', async () => {
    const id = await newDelivery();
    await advance(id, 'accept', 'release');
    expect(await jobExists(id)).toBe(true);
    expect((await getDelivery(id)).driverId).toBeUndefined();
    expect((await doAction(id, driver2, { action: 'accept' })).status).toBe(200);
  });

  test('cancelling works until pickup and removes the job', async () => {
    const id = await newDelivery();
    expect((await doAction(id, seller, { action: 'cancel' })).status).toBe(200);
    expect(await jobExists(id)).toBe(false);
    const picked = await newDelivery();
    await advance(picked, 'accept', 'pick_up');
    expect((await doAction(picked, seller, { action: 'cancel' })).status).toBe(409);
  });

  test('a failed delivery is only returned when the seller says so', async () => {
    const id = await newDelivery();
    await advance(id, 'accept', 'pick_up');
    expect((await doAction(id, driver, { action: 'fail', reason: 'Nobody home' })).status).toBe(200);
    expect((await doAction(id, driver, { action: 'confirm_return' })).status).toBe(403);
    expect((await doAction(id, seller, { action: 'confirm_return' })).status).toBe(200);
    expect((await getDelivery(id)).status).toBe('returned');
  });

  test('disputes are opened by either side and closed by an admin', async () => {
    const id = await newDelivery();
    const dispute = { action: 'dispute', reason: 'Broken' };
    expect((await doAction(id, seller, dispute)).status).toBe(409); // no driver yet
    await advance(id, 'accept');
    expect((await doAction(id, seller, dispute)).status).toBe(200);
    const resolve = { action: 'resolve_dispute', resolution: 'Refund' };
    expect((await doAction(id, seller, resolve)).status).toBe(403);
    expect((await doAction(id, admin, resolve)).status).toBe(200);
    expect((await getDelivery(id)).dispute).toMatchObject({ open: false, resolution: 'Refund' });
  });
});

describe('tracking', () => {
  const open = async (token: string) => read(await track(request(), { params: Promise.resolve({ token }) }));

  test('works signed out, hides private details, shows the code only on the way', async () => {
    const id = await newDelivery();
    const { trackingToken, code } = await getSecret(id);
    const before = await open(trackingToken);
    expect(before).toMatchObject({ status: 200, body: { code: null, driver: null, amountDue: 21561 } });
    await advance(id, 'accept', 'pick_up');
    const after = await open(trackingToken);
    expect(after.body).toMatchObject({ code, driver: { name: 'Name' } });
    expect(JSON.stringify(after.body)).not.toMatch(/Secret Street|Hidden Close|Rec"|08000000003/);
    expect((await open('f'.repeat(32))).status).toBe(404);
    expect((await open(id)).status).toBe(404);
  });

  test('location is saved at most once per interval and only while active', async () => {
    const id = await newDelivery();
    const send = async (lat: number) => (await read(await location(request({ lat, lng: 3 }, driver)))).body.updated;
    expect(await send(1)).toBe(0);
    await advance(id, 'accept');
    expect(await send(2)).toBe(1);
    expect(await send(3)).toBe(0);
    expect((await getDelivery(id)).currentLocation.lat).toBe(2);
  });
});

test('demo login adds sample jobs once', async () => {
  for (const role of ['seller', 'driver']) {
    expect((await read(await demo(request({ role })))).body.token).toBeTruthy();
  }
  expect((await demo(request({ role: 'admin' }))).status).toBe(400);
  expect((await adminDb().collection('jobs').get()).size).toBe(2);
});
