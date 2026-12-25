import { z } from "zod";

export const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"] as const;

export const pincodeSchema = z.string().trim().regex(/^[1-9]\d{5}$/);
export const addressSchema = z.object({
  recipient: z.string().trim().min(2).max(120),
  phone: z.string().transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|0)/, "")).pipe(z.string().regex(/^[6-9]\d{9}$/)),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200),
  city: z.string().trim().min(2).max(80),
  state: z.enum(STATES),
  pincode: pincodeSchema,
});
export type AddressInput = z.input<typeof addressSchema>;

export const checkoutSchema = z.object({
  fulfilment: z.enum(["delivery", "pickup"]),
  payment: z.enum(["cod", "razorpay"]),
  addressId: z.uuid().nullable(),
  coupon: z.string().trim().max(20).nullable(),
});
export const placeSchema = checkoutSchema.extend({
  prescriptionIds: z.array(z.uuid()).max(5),
  expectedTotal: z.int().nonnegative(),
  key: z.uuid(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const RX_TYPES = ["image/jpeg", "image/png", "application/pdf"] as const;
export const RX_MAX_BYTES = 10 * 1024 * 1024;
