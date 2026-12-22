// Supabase Edge Function: নতুন ড্রপশিপ অর্ডারের নোটিফিকেশন (Telegram + Google Sheet + ঐচ্ছিক WhatsApp)
// Deploy: supabase functions deploy notify-ds-order
// Secrets: দেখুন docs/DROPSHIP-SETUP.md
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] as string));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "NOT_LOGGED_IN" }, 401);

    const { data: partner } = await admin.from("ds_partners").select("*").eq("user_id", u.user.id).maybeSingle();
    const { data: isAdmin } = await admin.from("admins").select("id").eq("id", u.user.id).maybeSingle();
    if (!partner && !isAdmin) return json({ error: "FORBIDDEN" }, 403);

    const body = await req.json().catch(() => ({}));
    let q = admin.from("ds_orders").select("*,ds_order_items(*)");
    if (body.orderId) q = q.eq("id", body.orderId);
    else if (partner) q = q.eq("partner_id", partner.id).order("id", { ascending: false }).limit(1);
    else return json({ error: "NO_ORDER" }, 400);
    const { data: rows } = await q;
    const o = rows?.[0];
    if (!o) return json({ error: "NOT_FOUND" }, 404);
    // ড্রপশিপার শুধু নিজের অর্ডারের জন্য পাঠাতে পারবে
    if (!isAdmin && o.partner_id !== partner?.id) return json({ error: "FORBIDDEN" }, 403);

    const { data: p } = await admin.from("ds_partners").select("name,mobile,code").eq("id", o.partner_id).maybeSingle();
    const items = (o.ds_order_items ?? []) as Array<{ product_name: string; variant_note: string; qty: number; sell: number }>;
    const lines = items.map((i) => `• ${i.product_name} ${i.variant_note ? `(${i.variant_note})` : ""} ×${i.qty} = ৳${i.sell * i.qty}`).join("\n");
    const total = Number(o.subtotal) + Number(o.delivery_charge);
    const text =
      `🛍 নতুন ড্রপশিপ অর্ডার ${o.order_no ?? "#" + o.id}\n` +
      `ড্রপশিপার: ${p?.name ?? "-"} (${p?.mobile ?? "-"}) কোড ${p?.code ?? "-"}\n` +
      `কাস্টমার: ${o.customer_name} · ${o.customer_mobile}\nঠিকানা: ${o.address}\n${lines}\n` +
      `সাবটোটাল ৳${o.subtotal} + ডেলিভারি ৳${o.delivery_charge} = ক্যাশ অন ডেলিভারি ৳${total}\n` +
      `ড্রপশিপারের লাভ ৳${o.profit}` + (o.note ? `\nনোট: ${o.note}` : "");

    const jobs: Record<string, Promise<unknown>> = {};

    const tgToken = Deno.env.get("TELEGRAM_BOT_TOKEN"), tgChat = Deno.env.get("TELEGRAM_CHAT_ID");
    if (tgToken && tgChat)
      jobs.telegram = fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: tgChat, text: esc(text), parse_mode: "HTML" })
      }).then((r) => r.ok || Promise.reject(new Error("telegram " + r.status)));

    const sheet = Deno.env.get("GSHEET_WEBHOOK_URL");
    if (sheet)
      jobs.sheet = fetch(sheet, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          secret: Deno.env.get("GSHEET_SECRET") ?? "", order_no: o.order_no ?? o.id, created_at: o.created_at, status: o.status,
          partner: p?.name, partner_mobile: p?.mobile, partner_code: p?.code, customer: o.customer_name, mobile: o.customer_mobile,
          address: o.address, items: lines.replace(/\n/g, " | "), subtotal: o.subtotal, delivery: o.delivery_charge, cod_total: total, profit: o.profit, note: o.note ?? ""
        })
      }).then((r) => r.ok || Promise.reject(new Error("sheet " + r.status)));

    // WhatsApp Cloud API (Meta): ঐচ্ছিক। 24 ঘণ্টার বাইরে হলে অনুমোদিত টেমপ্লেট লাগে।
    const waTok = Deno.env.get("WHATSAPP_TOKEN"), waId = Deno.env.get("WHATSAPP_PHONE_ID"), waTo = Deno.env.get("WHATSAPP_ADMIN_TO");
    if (waTok && waId && waTo)
      jobs.whatsapp = fetch(`https://graph.facebook.com/v20.0/${waId}/messages`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${waTok}` },
        body: JSON.stringify({ messaging_product: "whatsapp", to: waTo, type: "text", text: { body: text } })
      }).then((r) => r.ok || Promise.reject(new Error("whatsapp " + r.status)));

    const keys = Object.keys(jobs);
    const res = await Promise.allSettled(Object.values(jobs));
    const result: Record<string, string> = {};
    keys.forEach((k, i) => (result[k] = res[i].status === "fulfilled" ? "ok" : String((res[i] as PromiseRejectedResult).reason)));
    return json({ ok: true, sent: result });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
