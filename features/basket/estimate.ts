import type { Catalogue } from "../catalogue/queries";
import type { Basket } from "./store";

export interface Line {
  id: string;
  quantity: number;
  unitPrice: number;
}

/** Prices the basket with today's list. The server prices it again when booking. */
export function estimate(basket: Basket, catalogue: Catalogue) {
  const service = catalogue.services.find((s) => s.id === basket.serviceId) ?? catalogue.services[0];
  const lines: Line[] = [];
  let skipped = 0;
  for (const [id, quantity] of Object.entries(basket.items)) {
    const unitPrice = catalogue.items.find((i) => i.id === id)?.prices[service?.id ?? ""];
    if (unitPrice) lines.push({ id, quantity, unitPrice });
    else skipped += quantity;
  }
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  return {
    service, lines, skipped, subtotal,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.length ? subtotal + catalogue.deliveryFee : 0,
  };
}
