import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'seller' | 'driver' | 'admin';

export interface User {
  uid: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  vehicleInfo?: string;
  online?: boolean;
  verified?: boolean;
  createdAt: Timestamp;
}

export type DeliveryState =
  | 'pending'
  | 'assigned'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'failed'
  | 'returned';

export type ItemSize = 'small' | 'medium' | 'large';

export interface ItemDetails {
  name: string;
  size: ItemSize;
  weight: number;
  fragile: boolean;
}

export interface Place {
  address: string;
  area: string;
  state: string;
}

export interface TrackingEntry {
  status: DeliveryState;
  timestamp: Timestamp;
  note?: string;
}

export interface Location {
  lat: number;
  lng: number;
}

/** Cash the driver takes at the door on the seller's behalf. */
export interface CashRecord {
  /** Price of the goods, owed to the seller. */
  goodsAmount: number;
  /** Goods plus the fee, when the recipient pays the fee. */
  amountDue: number;
  amountCollected?: number;
  collectedAt?: Timestamp;
  /** Driver says the goods money has been handed over. */
  remittedAt?: Timestamp;
  /** Seller confirms it arrived. */
  confirmedAt?: Timestamp;
}

export interface Dispute {
  open: boolean;
  reason: string;
  openedBy: 'seller' | 'driver';
  openedAt: Timestamp;
  resolution?: string;
  resolvedAt?: Timestamp;
}

export interface DeliveryFeedback {
  rating: number;
  comment: string;
  timestamp: Timestamp;
}

export type FeePayer = 'seller' | 'recipient';

export interface Delivery {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string;
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  recipientName: string;
  recipientPhone: string;
  pickup: Place;
  dropoff: Place;
  itemDetails: ItemDetails;
  fee: number;
  feePaidBy: FeePayer;
  cash: CashRecord;
  status: DeliveryState;
  currentLocation?: Location;
  locationUpdatedAt?: Timestamp;
  trackingHistory: TrackingEntry[];
  dispute?: Dispute;
  feedback?: DeliveryFeedback;
  hasProof?: boolean;
  deliveredAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** What verified drivers see before accepting. */
export interface Job {
  id: string;
  sellerName: string;
  pickup: Omit<Place, 'address'>;
  dropoff: Omit<Place, 'address'>;
  itemDetails: ItemDetails;
  fee: number;
  feePaidBy: FeePayer;
  goodsAmount: number;
  createdAt: Timestamp;
}

export interface DeliverySecret {
  sellerId: string;
  trackingToken: string;
  code: string;
}

export interface PublicTracking {
  reference: string;
  status: DeliveryState;
  history: { status: DeliveryState; at: string }[];
  from: string;
  to: string;
  driver: { name: string; phone: string } | null;
  location: (Location & { at: string }) | null;
  amountDue: number;
  /** Shown once the parcel is with the driver, for the recipient to read out. */
  code: string | null;
  canRate: boolean;
}

export interface Analytics {
  totalDeliveries: number;
  totalFees: number;
  completedDeliveries: number;
  activeDeliveries: number;
  unsuccessfulDeliveries: number;
  averageRating: number;
  cashOwed: number;
}

export interface DriverEarnings {
  daily: number;
  weekly: number;
  monthly: number;
  total: number;
  fromSellers: number;
  fromRecipients: number;
}
