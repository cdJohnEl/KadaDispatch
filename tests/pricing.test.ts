import { expect, test } from 'vitest';
import { PRICES, quote, STATES, zoneFor } from '@/lib/pricing';

const base = {
  fromState: 'Lagos',
  toState: 'Lagos',
  weight: 1,
  fragile: false,
  feePaidBy: 'seller' as const,
  goodsAmount: 0,
};

test('covers the 36 states and the FCT', () => {
  expect(new Set(STATES).size).toBe(37);
});

test('longer trips cost more', () => {
  expect(zoneFor('Lagos', 'Lagos')).toBe('same_state');
  expect(zoneFor('Lagos', 'Oyo')).toBe('same_region');
  expect(zoneFor('Lagos', 'FCT Abuja')).toBe('other_region');
  expect(quote({ ...base, toState: 'FCT Abuja' }).fee).toBeGreaterThan(quote(base).fee);
});

test('adds weight, fragile and cash handling', () => {
  expect(quote(base).fee).toBe(PRICES.zones.same_state + 30);
  const full = quote({ ...base, weight: 10, fragile: true, feePaidBy: 'recipient', goodsAmount: 5000 });
  expect(full.fee).toBe(Math.round((1500 + 300 + 300) * 1.02));
  expect(full.amountDue).toBe(5000 + full.fee);
});

test('the recipient pays only for the goods when the seller pays the fee', () => {
  expect(quote({ ...base, goodsAmount: 5000 }).amountDue).toBe(5000);
  expect(quote(base).amountDue).toBe(0);
});
