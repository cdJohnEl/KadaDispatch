import type { DeliveryState, Place } from './types';

export const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`;

export const fullAddress = (place: Place) => `${place.address}, ${place.area}, ${place.state}`;

export const mapsUrl = (destination: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

export const telUrl = (phone: string) => `tel:${phone.replace(/[^+\d]/g, '')}`;

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

export const STATUS_LABELS: Record<DeliveryState, string> = {
  pending: 'Waiting for a driver',
  assigned: 'Driver assigned',
  picked_up: 'Picked up',
  in_transit: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  failed: 'Could not be delivered',
  returned: 'Returned to seller',
};

export const STATUS_COLORS: Record<DeliveryState, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  assigned: 'bg-blue-100 text-blue-800',
  picked_up: 'bg-purple-100 text-purple-800',
  in_transit: 'bg-orange-100 text-orange-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-800',
  failed: 'bg-red-100 text-red-800',
  returned: 'bg-gray-100 text-gray-800',
};
