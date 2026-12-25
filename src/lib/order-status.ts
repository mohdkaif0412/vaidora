import type { Database } from "@/lib/database.types";

export type OrderStatus = Database["public"]["Enums"]["order_status"];
type Shape = { status: OrderStatus; fulfilment: "delivery" | "pickup" };

/** Pickup orders use the same steps under friendlier names. */
export const shownStatus = ({ status, fulfilment }: Shape) =>
  fulfilment === "pickup" && status === "out_for_delivery" ? "ready" : fulfilment === "pickup" && status === "delivered" ? "collected" : status;

/** The steps this order will pass through. */
export const stepsFor = (fulfilment: Shape["fulfilment"], needsRx: boolean) =>
  (["placed", ...(needsRx ? ["rx_review"] : []), "confirmed", "packed", "out_for_delivery", "delivered"] as OrderStatus[])
    .map((status) => ({ status, shown: shownStatus({ status, fulfilment }) }));

export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  placed: ["confirmed", "cancelled"], rx_review: ["cancelled"], confirmed: ["packed", "cancelled"], packed: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"], delivered: [], cancelled: [], refunded: [],
};
