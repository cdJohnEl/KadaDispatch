import { verifySchema } from '@/lib/schemas';
import { adminDb } from '@/lib/server/firebase-admin';
import { HttpError, parse, respond } from '@/lib/server/http';
import { requireUser } from '@/lib/server/session';

export const POST = (request: Request) =>
  respond(async () => {
    await requireUser(request, 'admin');
    const { uid, verified } = await parse(request, verifySchema);
    const ref = adminDb().collection('users').doc(uid);
    if ((await ref.get()).get('role') !== 'driver') throw new HttpError(404, 'Driver not found');
    await ref.update({ verified });
  });
