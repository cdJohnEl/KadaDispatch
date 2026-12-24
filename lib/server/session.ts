import 'server-only';
import type { User, UserRole } from '@/lib/types';
import { adminAuth, adminDb } from './firebase-admin';
import { HttpError } from './http';

export async function requireUid(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new HttpError(401, 'Please sign in');
  const auth = adminAuth();
  try {
    return await auth.verifyIdToken(token);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again');
  }
}

export async function requireUser(request: Request, ...roles: UserRole[]): Promise<User> {
  const { uid } = await requireUid(request);
  const snapshot = await adminDb().doc(`users/${uid}`).get();
  if (!snapshot.exists) throw new HttpError(403, 'Finish signing up first');
  const user = { ...snapshot.data(), uid } as User;
  if (roles.length && !roles.includes(user.role)) {
    throw new HttpError(403, 'Your account cannot do this');
  }
  return user;
}
