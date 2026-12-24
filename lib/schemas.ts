import { z } from 'zod';
import { STATES } from './pricing';

const text = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long`);

const phone = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .regex(/^\+?[0-9][0-9 -]{6,18}$/, `${label} must be a valid phone number`);

const state = (label: string) =>
  z.string({ error: `${label} is required` }).refine((value) => STATES.includes(value), {
    error: `${label} must be a Nigerian state, for example "Lagos" or "FCT Abuja"`,
  });

export const profileSchema = z.object({
  // Admins are created in the Firebase console, never by signing up.
  role: z.enum(['seller', 'driver']),
  name: text('Name', 80),
  phone: phone('Phone number'),
  vehicleInfo: z.string().trim().max(80).optional(),
});

export const deliverySchema = z.object({
  pickupAddress: text('Pickup address', 300),
  pickupArea: text('Pickup area', 80),
  pickupState: state('Pickup state'),
  dropoffAddress: text('Drop-off address', 300),
  dropoffArea: text('Drop-off area', 80),
  dropoffState: state('Drop-off state'),
  recipientName: text('Recipient name', 80),
  recipientPhone: phone('Recipient phone'),
  itemName: text('Item name', 120),
  itemSize: z.enum(['small', 'medium', 'large'], { error: 'Size must be small, medium or large' }),
  itemWeight: z
    .number({ error: 'Weight must be a number' })
    .min(0.1, 'Weight must be at least 0.1 kg')
    .max(1000, 'Weight must be 1,000 kg or less'),
  fragile: z.boolean(),
  feePaidBy: z.enum(['seller', 'recipient'], { error: 'Fee must be paid by seller or recipient' }),
  goodsAmount: z
    .number({ error: 'Amount to collect must be a number' })
    .int('Amount to collect must be in whole naira')
    .min(0, 'Amount to collect cannot be negative')
    .max(10_000_000, 'Amount to collect is too large'),
});

export type DeliveryInput = z.infer<typeof deliverySchema>;

export const MAX_BULK = 100;
export const bulkSchema = z.object({
  deliveries: z.array(deliverySchema).min(1).max(MAX_BULK, `Upload at most ${MAX_BULK} deliveries at a time`),
});

/** Base64 grows a file by a third, so this stays well under Firestore's 1 MiB document limit. */
export const MAX_PROOF_CHARS = 700_000;

export const proofSchema = z.object({
  type: z.enum(['signature', 'photo']),
  dataUrl: z
    .string()
    .max(MAX_PROOF_CHARS, 'The proof image is too large')
    .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/, 'The proof must be a PNG or JPEG image'),
});

const reason = text('Reason', 500);

export const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('accept') }),
  z.object({ action: z.literal('release') }),
  z.object({ action: z.literal('pick_up') }),
  z.object({ action: z.literal('start') }),
  z.object({
    action: z.literal('complete'),
    code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit delivery code'),
    cashConfirmed: z.boolean().default(false),
    proof: proofSchema.optional(),
  }),
  z.object({ action: z.literal('fail'), reason }),
  z.object({ action: z.literal('confirm_return') }),
  z.object({ action: z.literal('cancel') }),
  z.object({ action: z.literal('remit') }),
  z.object({ action: z.literal('confirm_remittance') }),
  z.object({ action: z.literal('dispute'), reason }),
  z.object({ action: z.literal('resolve_dispute'), resolution: text('Resolution', 500) }),
]);

export type DeliveryAction = z.input<typeof actionSchema>;

export const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default(''),
});

export const verifySchema = z.object({ uid: z.string().min(1), verified: z.boolean() });
