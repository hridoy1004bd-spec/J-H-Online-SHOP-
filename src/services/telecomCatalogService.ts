import { supabase } from "../lib/supabase";

/** রিসেলার হোমের সার্ভিস টাইল (কলিং কার্ড, রিচার্জ কার্ড, VPN, মোবাইল কার্ড…) — অ্যাডমিন যোগ/বদলাতে পারে */
export interface TelTile {
  id: number;
  label: string;
  icon: string;
  color: string;
  kind: "shop" | "link";
  category: string;
  url: string;
  need_cards: boolean;
  sort_order: number;
  is_active: boolean;
}

/** হোমের ব্যানার */
export interface TelBanner {
  id: number;
  title: string;
  subtitle: string;
  button_text: string;
  bg1: string;
  bg2: string;
  go_view: string;
  sort_order: number;
  is_active: boolean;
}

export const BANNER_GO: { k: string; label: string }[] = [
  { k: "none", label: "কোথাও না" },
  { k: "deposit", label: "Add Money" },
  { k: "recharge", label: "Topup" },
  { k: "shop", label: "পণ্য / কার্ড" },
  { k: "saudi", label: "Saudi Voucher" },
  { k: "mb", label: "M.Banking" }
];

/** টাইলের জন্য রেডি প্রিসেট (অ্যাডমিন এক ট্যাপে যোগ করে) */
export const TILE_PRESETS: { label: string; icon: string; color: string; category: string }[] = [
  { label: "Calling card", icon: "ticket", color: "#e5126f", category: "call" },
  { label: "Recharge card", icon: "zap", color: "#16a34a", category: "recharge card" },
  { label: "VPN cards", icon: "shield", color: "#4f46e5", category: "vpn" },
  { label: "Mobile card", icon: "phone", color: "#0ea5e9", category: "mobile card" },
  { label: "Gift card", icon: "gift", color: "#ec4899", category: "gift card" },
  { label: "Game card", icon: "game", color: "#ef4444", category: "game" },
  { label: "Internet card", icon: "wifi", color: "#14b8a6", category: "internet card" }
];

export async function loadCatalog(): Promise<{ tiles: TelTile[]; banners: TelBanner[] }> {
  const [t, b] = await Promise.all([
    supabase.from("telecom_tiles").select("*").eq("is_active", true).order("sort_order").order("id"),
    supabase.from("telecom_banners").select("*").eq("is_active", true).order("sort_order").order("id")
  ]);
  return { tiles: (t.data ?? []) as TelTile[], banners: (b.data ?? []) as TelBanner[] };
}

/** পণ্য কোন ক্যাটাগরি-কী-তে পড়ে (ক্যাটাগরি বা নামে শব্দটা থাকলেই মিলবে) */
export function productMatches(p: { category?: string | null; name: string }, key: string): boolean {
  if (!key || key === "all") return true;
  const text = `${p.category ?? ""} ${p.name}`.toLowerCase();
  if (key === "global") return /dollar|global|usd/.test(text);
  return text.includes(key.toLowerCase());
}
