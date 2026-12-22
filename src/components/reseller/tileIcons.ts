import { CreditCard, Gamepad2, Gift, Globe, Headphones, KeyRound, LucideIcon, ShieldCheck, ShoppingBag, Smartphone, Star, Ticket, Wallet, Wifi, Zap } from "lucide-react";

/** টাইলের আইকন নির্বাচন (অ্যাডমিন এই নাম থেকে বাছে) */
export const TILE_ICONS: Record<string, LucideIcon> = {
  ticket: Ticket,
  shield: ShieldCheck,
  zap: Zap,
  phone: Smartphone,
  card: CreditCard,
  gift: Gift,
  wifi: Wifi,
  wallet: Wallet,
  bag: ShoppingBag,
  star: Star,
  globe: Globe,
  key: KeyRound,
  headset: Headphones,
  game: Gamepad2
};
export const tileIcon = (k: string): LucideIcon => TILE_ICONS[k] ?? Ticket;
