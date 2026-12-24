import { auth } from './firebase';
import type { DeliveryAction, DeliveryInput } from './schemas';
import type { Location, PublicTracking } from './types';

async function call<T>(path: string, body?: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.');
  return data as T;
}

export const createProfile = (profile: {
  role: 'seller' | 'driver';
  name: string;
  phone: string;
  vehicleInfo?: string;
}) => call<{ role: 'seller' | 'driver' }>('/api/profile', profile);

export const createDelivery = (delivery: DeliveryInput) =>
  call<{ ids: string[] }>('/api/deliveries', delivery);

export const createBulkDeliveries = (deliveries: DeliveryInput[]) =>
  call<{ ids: string[] }>('/api/deliveries/bulk', { deliveries });

export const deliveryAction = (id: string, action: DeliveryAction) =>
  call(`/api/deliveries/${id}`, action);

export const sendLocation = (location: Location) => call('/api/location', location);

export const setDriverVerified = (uid: string, verified: boolean) =>
  call('/api/verify-driver', { uid, verified });

export const getDemoToken = (role: 'seller' | 'driver') => call<{ token: string }>('/api/demo', { role });

export const fetchTracking = (token: string) =>
  call<PublicTracking>(`/api/track/${encodeURIComponent(token)}`);

export const sendFeedback = (token: string, feedback: { rating: number; comment: string }) =>
  call(`/api/track/${encodeURIComponent(token)}/feedback`, feedback);
