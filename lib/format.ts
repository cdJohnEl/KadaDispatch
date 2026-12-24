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
  pending: 'border-transparent bg-cash-soft text-foreground',
  assigned: 'border-transparent bg-accent text-primary',
  picked_up: 'border-transparent bg-accent text-primary',
  in_transit: 'border-transparent bg-primary text-primary-foreground',
  delivered: 'border-transparent bg-success-soft text-success',
  cancelled: 'border-border bg-background text-muted-foreground',
  failed: 'border-transparent bg-problem text-destructive',
  returned: 'border-border bg-background text-muted-foreground',
};
