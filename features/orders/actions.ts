"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { failure, type Result, success } from "@/lib/errors";
import { onlinePaymentEnabled } from "@/lib/payments";
import { callFunction, callRpc } from "@/lib/supabase/rpc";

const Id = z.guid();
const valid = (...ids: string[]) => ids.every((id) => Id.safeParse(id).success);

export async function confirmOrder(orderId: string, revision: number): Promise<Result<unknown>> {
  if (!valid(orderId) || !Number.isInteger(revision)) return failure("invalid_input");
  return callRpc("confirm_order", { p_order_id: orderId, p_revision: revision });
}

export async function requestCorrection(orderId: string, note: string): Promise<Result<unknown>> {
  if (!valid(orderId)) return failure("invalid_input");
  return callRpc("request_correction", { p_order_id: orderId, p_note: note.trim().slice(0, 500) || undefined });
}

export async function decideIssue(issueId: string, decision: "proceed" | "return"): Promise<Result<unknown>> {
  if (!valid(issueId) || !["proceed", "return"].includes(decision)) return failure("invalid_input");
  return callRpc("decide_issue", { p_issue_id: issueId, p_decision: decision });
}

export async function cancelOrder(orderId: string, reason: string): Promise<Result<unknown>> {
  if (!valid(orderId)) return failure("invalid_input");
  return callRpc("cancel_order", { p_order_id: orderId, p_reason: reason.trim().slice(0, 500) || undefined });
}

export async function issueDeliveryCode(orderId: string): Promise<Result<string>> {
  if (!valid(orderId)) return failure("invalid_input");
  return callRpc("issue_delivery_code", { p_order_id: orderId });
}

export async function fileComplaint(id: string, orderId: string, message: string): Promise<Result<unknown>> {
  const text = z.string().trim().min(1).max(2000).safeParse(message);
  if (!valid(id, orderId) || !text.success) return failure("invalid_input");
  return callRpc("file_complaint", { p_id: id, p_order_id: orderId, p_message: text.data });
}

/**
 * Test mode only. The amount comes from the server and the id is one the fake
 * provider understands; the real provider would answer that it does not exist.
 */
export async function payInTestMode(orderId: string, paymentId: string): Promise<Result> {
  if (!onlinePaymentEnabled()) return failure("not_allowed");
  if (!valid(orderId, paymentId)) return failure("invalid_input");
  const created = await callFunction<{ amount_halalas: number }>("create-payment", { payment_id: paymentId, order_id: orderId });
  if (!created.ok) return created;
  const verified = await callFunction<{ status: string }>("verify-payment", {
    payment_id: paymentId, provider_payment_id: `fake_paid_${created.data.amount_halalas}_${paymentId}`,
  });
  if (!verified.ok) return verified;
  refresh();
  return verified.data.status === "paid" ? success(null) : failure("payment_mismatch");
}
