"use client";
import { useSyncExternalStore } from "react";

/** Kept on this device only: ids and quantities, never prices or personal data. */
export interface Basket {
  serviceId: string | null;
  items: Record<string, number>;
}

/** A business fills its own basket, so it never mixes with a personal one. */
export type BasketKind = "personal" | "business";
export const maxQuantity: Record<BasketKind, number> = { personal: 200, business: 2000 };

const keys: Record<BasketKind, string> = { personal: "basket", business: "business-basket" };
const empty: Basket = { serviceId: null, items: {} };
const listeners = new Set<() => void>();
const cached: Partial<Record<BasketKind, { text: string | null; basket: Basket }>> = {};

/** Anything unexpected in storage becomes an empty basket. */
export function parseBasket(text: string | null, max = maxQuantity.personal): Basket {
  try {
    const value = JSON.parse(text ?? "") as Partial<Basket>;
    const items = Object.fromEntries(
      Object.entries(value.items ?? {}).filter(([, n]) => Number.isInteger(n) && n > 0 && n <= max),
    );
    return { serviceId: typeof value.serviceId === "string" ? value.serviceId : null, items };
  } catch {
    return empty;
  }
}

function read(kind: BasketKind): Basket {
  const text = localStorage.getItem(keys[kind]);
  const known = cached[kind];
  if (known && known.text === text) return known.basket;
  const basket = parseBasket(text, maxQuantity[kind]);
  cached[kind] = { text, basket };
  return basket;
}

export function saveBasket(basket: Basket, kind: BasketKind = "personal") {
  localStorage.setItem(keys[kind], JSON.stringify(basket));
  for (const listener of listeners) listener();
}

export const clearBasket = (kind: BasketKind) => saveBasket(empty, kind);

export function useBasket(kind: BasketKind = "personal"): Basket {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
      };
    },
    () => read(kind),
    () => empty,
  );
}
