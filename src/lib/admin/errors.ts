const MESSAGES: Record<string, string> = {
  FORBIDDEN: "Your role can't do that.", NOT_A_PHARMACIST: "Only a registered pharmacist can do that.", NOT_FOUND: "That record no longer exists.", ALREADY_REVIEWED: "This has already been reviewed.",
  RX_NOT_APPROVED: "A pharmacist must approve the prescription first.", PAYMENT_PENDING: "The customer hasn't paid online yet.", STOCK_NOT_HELD: "The reserved stock has expired or is no longer held. Cancel this order and place it again with fresh stock.",
  BAD_TRANSITION: "The order can't move to that status from here.", PRESCRIPTION_NOT_VALID: "The prescription is out of date.", PRESCRIPTION_MISMATCH: "That prescription belongs to another customer.", QTY_NOT_COVERED: "The approved quantity must cover what was ordered.",
  BAD_DATE: "The prescription date can't be in the future.", BAD_QTY: "Quantity must be more than zero.", ALREADY_EXPIRED: "That batch has already expired.", BATCH_MISMATCH: "This batch number exists with a different expiry or MRP. Check the pack.",
  REASON_REQUIRED: "Give a reason of at least 3 characters.", BELOW_RESERVED: "Some of this stock is held for orders, so it can't go that low.", SCHEDULE_CHANGE_FORBIDDEN: "Only a pharmacist or owner can change a medicine's schedule.",
  RX_PROMOTION_FORBIDDEN: "Prescription medicines can't be promoted.", LAST_OWNER: "The store needs at least one active owner.", NOT_DELIVERY_STAFF: "Choose an active delivery staff member.",
};
const CONSTRAINTS: Record<string, string> = {
  price_within_mrp: "The selling price can't be more than the MRP.", only_otc_featured: "Only non-prescription products can be featured.", pharmacist_needs_registration: "A pharmacist needs a registration number.",
  percent_range: "A percentage must be 100 or less.", one_target: "Link a banner to a product or a category, not both.", products_hsn_check: "HSN must be 4 to 8 digits.", approval_is_complete: "Fill in the doctor, patient and both dates.", rejection_has_reason: "Give a reason.",
};
/** Turns a database error into something a shopkeeper can act on. */
export function explain(error: { message: string; code?: string; details?: string | null }) {
  if (MESSAGES[error.message]) return MESSAGES[error.message];
  if (error.code === "42501") return MESSAGES.FORBIDDEN;
  if (error.code === "23505") return "Something with that name, code or number already exists.";
  if (error.code === "23503") return "That is linked to other records, so it can't be changed this way.";
  const constraint = /constraint "([^"]+)"/.exec(error.message)?.[1];
  if (constraint) return CONSTRAINTS[constraint] ?? "One of the values isn't allowed. Check the form.";
  console.error("admin database error", error);
  return "That didn't save. Please try again.";
}
export type State = { ok?: string; error?: string; fields?: Record<string, string> };
