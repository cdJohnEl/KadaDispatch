import type { FeePayer } from './types';

/**
 * Zone prices in naira. These are the only numbers to edit when prices change:
 * the form preview, bulk upload and the server all use them.
 */
export const PRICES = {
  zones: {
    same_state: 1500,
    same_region: 11000,
    other_region: 31000,
  },
  perKg: 30,
  fragile: 300,
  /** Share of the fee added when the driver handles cash at the door. */
  cashHandling: 0.02,
} as const;

export type Zone = keyof typeof PRICES.zones;

export const ZONE_LABELS: Record<Zone, string> = {
  same_state: 'Within the same state',
  same_region: 'Another state in the same region',
  other_region: 'Another region',
};

const REGIONS: Record<string, string[]> = {
  'North Central': ['Benue', 'FCT Abuja', 'Kogi', 'Kwara', 'Nasarawa', 'Niger', 'Plateau'],
  'North East': ['Adamawa', 'Bauchi', 'Borno', 'Gombe', 'Taraba', 'Yobe'],
  'North West': ['Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Sokoto', 'Zamfara'],
  'South East': ['Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo'],
  'South South': ['Akwa Ibom', 'Bayelsa', 'Cross River', 'Delta', 'Edo', 'Rivers'],
  'South West': ['Ekiti', 'Lagos', 'Ogun', 'Ondo', 'Osun', 'Oyo'],
};

export const STATES = Object.values(REGIONS).flat().sort();

const regionOf = (state: string) =>
  Object.keys(REGIONS).find((region) => REGIONS[region].includes(state));

export function zoneFor(fromState: string, toState: string): Zone {
  const from = regionOf(fromState);
  const to = regionOf(toState);
  if (!from || !to) throw new Error('Unknown state');
  if (fromState === toState) return 'same_state';
  return from === to ? 'same_region' : 'other_region';
}

export interface QuoteInput {
  fromState: string;
  toState: string;
  weight: number;
  fragile: boolean;
  feePaidBy: FeePayer;
  goodsAmount: number;
}

export interface Quote {
  zone: Zone;
  base: number;
  weight: number;
  fragile: number;
  cashHandling: number;
  fee: number;
  /** Everything the driver collects at the door. */
  amountDue: number;
}

export function quote(input: QuoteInput): Quote {
  const zone = zoneFor(input.fromState, input.toState);
  const base = PRICES.zones[zone];
  const weight = Math.round(input.weight * PRICES.perKg);
  const fragile = input.fragile ? PRICES.fragile : 0;
  const cashAtDoor = input.goodsAmount > 0 || input.feePaidBy === 'recipient';
  const cashHandling = cashAtDoor
    ? Math.round((base + weight + fragile) * PRICES.cashHandling)
    : 0;
  const fee = base + weight + fragile + cashHandling;
  const amountDue = input.goodsAmount + (input.feePaidBy === 'recipient' ? fee : 0);
  return { zone, base, weight, fragile, cashHandling, fee, amountDue };
}
