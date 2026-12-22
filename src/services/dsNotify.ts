import { supabase, FUNCTIONS_URL } from "../lib/supabase";

/**
 * ড্রপশিপ অর্ডার জমা হওয়ার পর Telegram, Google Sheet ও (ঐচ্ছিক) WhatsApp-এ পাঠায়।
 * সার্ভার ফাংশন: supabase/functions/notify-ds-order
 * ব্যর্থ হলেও অর্ডার আগেই জমা হয়ে গেছে, তাই এরর চেপে যাওয়া হয়।
 */
export async function notifyDsOrder(orderId?: number | string | null): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    await fetch(`${FUNCTIONS_URL}/notify-ds-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ orderId: orderId ?? null })
    });
  } catch {
    /* non-critical */
  }
}

/** ds_place_order-এর রিটার্ন ভ্যালু থেকে অর্ডার আইডি বের করে (সংখ্যা, অবজেক্ট বা অ্যারে হলেও চলবে) */
export function extractOrderId(res: unknown): number | string | null {
  if (res == null) return null;
  if (typeof res === "number" || typeof res === "string") return res;
  if (Array.isArray(res)) return extractOrderId(res[0]);
  if (typeof res === "object") {
    const o = res as Record<string, unknown>;
    const v = o.id ?? o.order_id ?? o.ds_place_order;
    return typeof v === "number" || typeof v === "string" ? v : null;
  }
  return null;
}
