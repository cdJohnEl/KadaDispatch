import { Timestamp } from 'firebase-admin/firestore';
import { profileSchema } from '@/lib/schemas';
import { adminDb } from '@/lib/server/firebase-admin';
import { HttpError, parse, respond } from '@/lib/server/http';
import { requireUid } from '@/lib/server/session';

export const POST = (request: Request) =>
  respond(async () => {
    const { uid, email } = await requireUid(request);
    const { vehicleInfo, ...profile } = await parse(request, profileSchema);
    if (profile.role === 'driver' && !vehicleInfo) throw new HttpError(400, 'Vehicle information is required');

    const ref = adminDb().doc(`users/${uid}`);
    await adminDb().runTransaction(async (tx) => {
      if ((await tx.get(ref)).exists) throw new HttpError(409, 'This account is already set up');
      tx.create(ref, {
        ...profile,
        uid,
        email: email ?? '',
        ...(profile.role === 'driver' && { vehicleInfo, online: false, verified: false }),
        createdAt: Timestamp.now(),
      });
    });
    return { role: profile.role };
  });
