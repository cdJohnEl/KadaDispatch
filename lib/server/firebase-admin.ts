import 'server-only';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpError } from './http';

function app() {
  const existing = getApps()[0];
  if (existing) return existing;

  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'demo-kadadispatch',
    });
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new HttpError(503, 'The server is not connected to Firebase yet');
  let account;
  try {
    account = JSON.parse(raw);
  } catch {
    // Never include the value itself in the error: it is a private key.
    throw new HttpError(503, 'FIREBASE_SERVICE_ACCOUNT is not valid JSON');
  }
  return initializeApp({ credential: cert(account) });
}

export const adminAuth = () => getAuth(app());
export const adminDb = () => getFirestore(app());
