"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Refreshes the page when the order changes, when the tab is opened again (live
 * events can be missed while it sleeps), and at a slow interval as a safety net.
 */
export function LiveRefresh({ orderId, seconds = 30 }: { orderId?: string; seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const update = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", update);
    const timer = setInterval(update, seconds * 1000);

    const supabase = createClient();
    const channel = supabase.channel(`page-${orderId ?? "orders"}-${crypto.randomUUID()}`);
    let waiting: ReturnType<typeof setTimeout> | undefined;
    const soon = () => { clearTimeout(waiting); waiting = setTimeout(update, 300); };
    channel.on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: orderId ? `id=eq.${orderId}` : undefined }, soon);
    if (orderId) channel.on("postgres_changes", { event: "*", schema: "public", table: "item_issues", filter: `order_id=eq.${orderId}` }, soon);
    // Join as the signed-in user. Without the token, Row Level Security sends nothing.
    let closed = false;
    void supabase.realtime.setAuth().then(() => {
      if (closed) return;
      let joined = false;
      channel.subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        // Catch up on anything that changed before the first join or while disconnected.
        if (joined) soon();
        joined = true;
      });
      soon();
    });

    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", update);
      clearInterval(timer);
      clearTimeout(waiting);
      void supabase.removeChannel(channel);
    };
  }, [orderId, router, seconds]);
  return null;
}
