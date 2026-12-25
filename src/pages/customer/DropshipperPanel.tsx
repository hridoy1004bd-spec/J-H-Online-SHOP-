import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BadgeCheck, Banknote, BookOpen, Box, ChartNoAxesCombined, ClipboardList, Package, Search, Share2, ShoppingBag, ShoppingBasket, Truck, Users, Wallet } from "lucide-react";
import { supabase } from "../../lib/supabase";
import KycForm from "../../components/KycForm";
import DsResellers from "../../components/DsResellers";
import DsProductSheet from "../../components/DsProductSheet";
import { notifyDsOrder } from "../../services/dsNotify";
import { mobileToInternalEmail } from "../../services/otpService";
import { isValidBangladeshiMobile } from "../../utils/validation";
import { kycErr } from "../../services/kycService";
import { useToast } from "../../contexts/ToastContext";
import {
  DS_STATUS_BN,
  DsLedger,
  DsMy,
  DsOrder,
  DsOrderStatus,
  DsPartner,
  DsProduct,
  DsSettings,
  DsWithdrawal,
  PRODUCT_SELECT,
  copyText,
  dsErr,
  dsRpc,
  fmtDT,
  productImage,
  productTitle,
  shareLink,
  statusClass,
  tk
} from "../../services/dropshipService";

type Tab = "home" | "products" | "mine" | "order" | "orders" | "detail" | "earn" | "resellers" | "guide";
const STEPS: DsOrderStatus[] = ["Pending", "Confirmed", "Shipped", "Delivered"];

const box = "rounded-2xl border border-slate-100 bg-white p-5 shadow-sm";
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500";
const btnG = "rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60";
const btnL = "rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-60";

function Row({ label, value, bold, green }: { label: string; value: string; bold?: boolean; green?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 text-sm ${bold ? "border-t border-border pt-2 text-base font-extrabold" : ""} ${green ? "font-extrabold text-emerald-700" : ""}`}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

interface Line {
  product_id: string;
  qty: string;
  variant: string;
}

export default function DropshipperPanel() {
  const { showToast } = useToast();
  const [ready, setReady] = useState(false);
  const [logged, setLogged] = useState(false);
  const [me, setMe] = useState<DsPartner | null>(null);
  const [settings, setSettings] = useState<DsSettings | null>(null);
  const [products, setProducts] = useState<DsProduct[]>([]);
  const [mine, setMine] = useState<DsMy[]>([]);
  const [orders, setOrders] = useState<DsOrder[]>([]);
  const [ledger, setLedger] = useState<DsLedger[]>([]);
  const [wds, setWds] = useState<DsWithdrawal[]>([]);
  const [tab, setTab] = useState<Tab>("home");
  const [detail, setDetail] = useState<DsOrder | null>(null);
  const [ofilter, setOfilter] = useState<string>("all");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  // আবেদন
  // নতুন অর্ডার
  const [lines, setLines] = useState<Line[]>([{ product_id: "", qty: "1", variant: "" }]);
  const [cName, setCName] = useState("");
  const [cMobile, setCMobile] = useState("");
  const [cAddr, setCAddr] = useState("");
  const [cNote, setCNote] = useState("");
  // টাকা তোলা
  const [wMethod, setWMethod] = useState("bKash");
  const [wAcc, setWAcc] = useState("");
  const [wAmt, setWAmt] = useState("");
  const [sheet, setSheet] = useState<DsProduct | null>(null);
  const [lm, setLm] = useState("");
  const [lp, setLp] = useState("");
  const [showPw, setShowPw] = useState(false);

  const load = useCallback(async () => {
    const {
      data: { session }
    } = await supabase.auth.getSession();
    if (!session) {
      setLogged(false);
      setReady(true);
      return;
    }
    setLogged(true);
    const { data: p } = await supabase.from("ds_partners").select("*").eq("user_id", session.user.id).maybeSingle();
    setMe((p as DsPartner) ?? null);
    if (p && (p as DsPartner).status === "Approved") {
      const pid = (p as DsPartner).id;
      const [s, pr, my, o, l, w] = await Promise.all([
        supabase.from("ds_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("ds_products").select(PRODUCT_SELECT).eq("is_active", true),
        supabase.from("ds_my_products").select("*").eq("partner_id", pid),
        supabase.from("ds_orders").select("*,ds_order_items(*)").eq("partner_id", pid).order("id", { ascending: false }).limit(100),
        supabase.from("ds_ledger").select("*").eq("partner_id", pid).order("id", { ascending: false }).limit(100),
        supabase.from("ds_withdrawals").select("*").eq("partner_id", pid).order("id", { ascending: false }).limit(50)
      ]);
      setSettings((s.data as DsSettings) ?? null);
      setProducts((pr.data ?? []) as unknown as DsProduct[]);
      setMine((my.data ?? []) as DsMy[]);
      setOrders((o.data ?? []) as DsOrder[]);
      setLedger((l.data ?? []) as DsLedger[]);
      setWds((w.data ?? []) as DsWithdrawal[]);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: () => Promise<unknown>, okMsg: string): Promise<boolean> {
    setBusy(true);
    try {
      await fn();
      showToast(okMsg, "success");
      await load();
      return true;
    } catch (e) {
      showToast(kycErr(e) ?? dsErr(e), "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const myMap = useMemo(() => {
    const m: Record<string, number> = {};
    mine.forEach((x) => (m[x.product_id] = Number(x.sell_price)));
    return m;
  }, [mine]);
  const prodMap = useMemo(() => {
    const m: Record<string, DsProduct> = {};
    products.forEach((x) => (m[x.product_id] = x));
    return m;
  }, [products]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => !q || productTitle(p).toLowerCase().includes(q));
  }, [products, search]);
  const myProducts = products.filter((p) => myMap[p.product_id] != null);

  const live = orders.filter((o) => ["Pending", "Confirmed", "Shipped"].includes(o.status));
  const delivered = orders.filter((o) => o.status === "Delivered");
  const pendingProfit = live.reduce((s, o) => s + Number(o.profit), 0);
  const deliveredSales = delivered.reduce((s, o) => s + Number(o.subtotal), 0);

  async function share(p: DsProduct) {
    if (!me) return;
    const ok = await copyText(shareLink(me.code, p.product_id));
    showToast(ok ? "লিংক কপি হয়েছে" : "কপি করা গেল না", ok ? "success" : "error");
  }

  // নতুন অর্ডারের হিসাব
  const calc = useMemo(() => {
    let sub = 0;
    let profit = 0;
    lines.forEach((l) => {
      const p = prodMap[l.product_id];
      const q = Math.max(0, Math.floor(Number(l.qty) || 0));
      if (p && myMap[l.product_id] != null) {
        sub += myMap[l.product_id] * q;
        profit += (myMap[l.product_id] - Number(p.wholesale)) * q;
      }
    });
    return { sub, profit, total: sub + Number(settings?.delivery_charge ?? 0) };
  }, [lines, prodMap, myMap, settings]);

  async function submitOrder() {
    const items = lines
      .filter((l) => l.product_id)
      .map((l) => ({ product_id: l.product_id, qty: Math.floor(Number(l.qty) || 0), variant_note: l.variant.trim() }));
    const payload = {
      partner: me?.name ?? "",
      partner_mobile: me?.mobile ?? "",
      customer: cName,
      mobile: cMobile,
      address: cAddr,
      note: cNote,
      items: lines
        .filter((l) => l.product_id && prodMap[l.product_id])
        .map((l) => ({ name: productTitle(prodMap[l.product_id]), variant: l.variant.trim(), qty: Math.floor(Number(l.qty) || 0), sell: myMap[l.product_id] ?? 0 })),
      subtotal: calc.sub,
      delivery: Number(settings?.delivery_charge ?? 0),
      total: calc.total,
      profit: calc.profit
    };
    const ok = await run(() => dsRpc("ds_place_order", { p_items: items, p_name: cName, p_mobile: cMobile, p_address: cAddr, p_note: cNote }), "অর্ডার জমা হয়েছে");
    if (ok) {
      void notifyDsOrder(payload); // Google Sheet + Telegram (Apps Script)
      setLines([{ product_id: "", qty: "1", variant: "" }]);
      setCName("");
      setCMobile("");
      setCAddr("");
      setCNote("");
      setTab("orders");
    }
  }

  async function addFromSheet(p: DsProduct, sell: number, qty: number, variant: string) {
    const ok = await run(() => dsRpc("ds_set_my_product", { p_product: p.product_id, p_sell: sell }), "অর্ডার তালিকায় যোগ হয়েছে");
    if (ok) {
      setLines((prev) => {
        const line: Line = { product_id: p.product_id, qty: String(qty), variant };
        const empty = prev.findIndex((l) => !l.product_id);
        return empty >= 0 ? prev.map((l, i) => (i === empty ? line : l)) : [...prev, line];
      });
      setSheet(null);
      setTab("order");
    }
  }

  async function saveMine(p: DsProduct, sell: number) {
    const ok = await run(() => dsRpc("ds_set_my_product", { p_product: p.product_id, p_sell: sell }), "My Products-এ রাখা হয়েছে");
    if (ok) setSheet(null);
  }

  function confirmOrder() {
    const ready = lines.filter((l) => l.product_id && Math.floor(Number(l.qty) || 0) >= 1);
    if (ready.length === 0) return showToast("অর্ডার তালিকায় কমপক্ষে একটি পণ্য দিন", "error");
    if (!cName.trim()) return showToast("কাস্টমারের নাম দিন", "error");
    if (!isValidBangladeshiMobile(cMobile)) return showToast("কাস্টমারের সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন", "error");
    if (cAddr.trim().length < 8) return showToast("পুরো ঠিকানা লিখুন (কমপক্ষে ৮ অক্ষর)", "error");
    void submitOrder();
  }

  async function doLogin() {
    if (!isValidBangladeshiMobile(lm)) return showToast("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন", "error");
    if (lp.length < 4) return showToast("পাসওয়ার্ড দিন", "error");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: mobileToInternalEmail(lm), password: lp });
    setBusy(false);
    if (error) return showToast("মোবাইল নম্বর বা পাসওয়ার্ড ভুল হয়েছে", "error");
    showToast("লগইন সফল", "success");
    await load();
  }

  if (!ready) return <div className="p-8 text-center text-sm text-slate-500">লোড হচ্ছে…</div>;

  const hero = (status: string) => (
    <div className="mb-5 rounded-3xl bg-teal p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <BadgeCheck size={14} /> ড্রপশিপার জোন
          </div>
          <h1 className="text-xl font-extrabold">J H Online SHOP</h1>
          <p className="mt-1 text-xs text-white/80">পণ্য নিজের দামে বিক্রি করুন, অর্ডার ট্র্যাক করুন, লাভ তুলুন।</p>
        </div>
        <div className="rounded-2xl bg-white/10 px-4 py-2 text-right">
          <p className="text-[11px] text-white/70">অ্যাকাউন্ট</p>
          <p className="font-bold text-amber-200">{status}</p>
          {me?.status === "Approved" && <p className="text-[11px] text-white/80">কোড: <b className="text-white">{me.code}</b></p>}
        </div>
      </div>
    </div>
  );

  const wrap = (c: React.ReactNode) => <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{c}</div>;

  if (!logged) {
    return wrap(
      <>
        {hero("লগইন দরকার")}
        <div className={box + " max-w-md"}>
          <h2 className="mb-3 text-lg font-bold">লগইন</h2>
          <form onSubmit={(e) => { e.preventDefault(); void doLogin(); }} className="space-y-3">
            <input className={inp} type="tel" inputMode="numeric" autoComplete="username" placeholder="মোবাইল নম্বর (01XXXXXXXXX)" value={lm} onChange={(e) => setLm(e.target.value)} />
            <div className="flex gap-2">
              <input className={inp} type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="পাসওয়ার্ড" value={lp} onChange={(e) => setLp(e.target.value)} />
              <button type="button" className={btnL} onClick={() => setShowPw(!showPw)}>{showPw ? "লুকান" : "দেখান"}</button>
            </div>
            <button type="submit" disabled={busy} className={btnG + " w-full"}>পাসওয়ার্ড দিয়ে লগইন</button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            নতুন? <Link to="/account" className="font-bold text-emerald-700">রেজিস্ট্রেশন</Link> · পাসওয়ার্ড ভুলে গেলে <Link to="/account" className="font-bold text-emerald-700">OTP দিয়ে ঢুকুন</Link>
          </p>
        </div>
      </>
    );
  }

  if (!me) {
    return wrap(
      <>
        {hero("আবেদন করুন")}
        <div className={box + " max-w-md"}>
          <h2 className="mb-1 text-lg font-bold">ড্রপশিপার হওয়ার আবেদন</h2>
          <p className="mb-4 text-xs text-slate-500">অ্যাডমিন অনুমোদন দিলে পণ্য যোগ করা, শেয়ার লিংক ও অর্ডার দেওয়া চালু হবে।</p>
          <KycForm
            kind="dropship"
            busy={busy}
            inpClass={inp}
            btnClass={btnG}
            ghostClass={btnL}
            onError={(m) => showToast(m, "error")}
            onSubmit={(k) => run(() => dsRpc("ds_apply2", { p: k }), "আবেদন জমা হয়েছে")}
          />
        </div>
      </>
    );
  }

  if (me.status !== "Approved") {
    return wrap(
      <>
        {hero(me.status === "Pending" ? "অনুমোদনের অপেক্ষায়" : me.status === "Suspended" ? "সাময়িক বন্ধ" : "গ্রহণ করা হয়নি")}
        <div className={box + " text-center text-sm text-slate-600"}>
          {me.status === "Pending" && "আপনার আবেদন যাচাই চলছে। অনুমোদনের পর এখানে পণ্য ও অর্ডার দেখতে পাবেন।"}
          {me.status === "Rejected" && "আপনার আবেদন গ্রহণ করা হয়নি। যোগাযোগ করুন।"}
          {me.status === "Suspended" && "আপনার অ্যাকাউন্ট সাময়িক বন্ধ আছে। যোগাযোগ করুন।"}
        </div>
      </>
    );
  }

  const dc = Number(settings?.delivery_charge ?? 0);
  const stats = [
    { label: "মোট অর্ডার", value: String(orders.length), icon: ShoppingBag },
    { label: "ডেলিভার্ড সেলস", value: tk(deliveredSales), icon: ChartNoAxesCombined },
    { label: "পেন্ডিং লাভ", value: tk(pendingProfit), icon: Package },
    { label: "ব্যালেন্স", value: tk(me.balance), icon: Wallet }
  ];
  const cartCount = lines.filter((l) => l.product_id).length;
  const tiles: { k: Tab; label: string; icon: typeof Package; badge?: number }[] = [
    { k: "products", label: "সকল প্রোডাক্টস", icon: Package },
    { k: "mine", label: "মাই প্রোডাক্টস", icon: BadgeCheck },
    { k: "order", label: "অর্ডার তালিকা", icon: ShoppingBasket, badge: cartCount },
    { k: "orders", label: "অর্ডার লিস্ট", icon: ClipboardList },
    { k: "earn", label: "ব্যালেন্স ও উইথড্র", icon: Wallet },
    { k: "resellers", label: "আমার রিসেলার", icon: Users },
    { k: "guide", label: "সেলস গাইডলাইন", icon: BookOpen }
  ];
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    const sum = orders.filter((o) => o.status !== "Cancelled" && o.status !== "Returned" && new Date(o.created_at).toDateString() === key).reduce((a, o) => a + Number(o.subtotal), 0);
    return { label: String(d.getDate()), sum };
  });
  const weekMax = Math.max(1, ...week.map((w) => w.sum));
  const shownOrders = orders.filter((o) => ofilter === "all" || o.status === ofilter);
  const wholesaleTotal = calc.sub - calc.profit;

  return wrap(
    <>
      {tab === "home" && hero("Approved")}
      {tab !== "home" && (
        <button onClick={() => setTab(tab === "detail" ? "orders" : "home")} className="press mb-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-sm font-bold text-teal">
          <ArrowLeft size={16} /> {tab === "detail" ? "অর্ডার লিস্ট" : "হোম"}
        </button>
      )}
      {settings?.notice && tab === "home" && <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">📢 {settings.notice}</div>}
      {settings && !settings.enabled && <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">ড্রপশিপিং এখন সাময়িক বন্ধ আছে। নতুন অর্ডার নেওয়া যাবে না।</div>}

      {tab === "home" && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-teal-tint text-teal"><Icon size={20} /></div>
                <p className="text-xs text-mute">{label}</p>
                <p className="mt-0.5 text-xl font-extrabold text-ink">{value}</p>
              </div>
            ))}
          </div>
          <div className="mb-4 rounded-2xl border-l-4 border-orange bg-white p-4 shadow-sm">
            <p className="font-extrabold text-teal">ডেলিভারি চার্জ ও লাভের নিয়ম</p>
            <p className="mt-1 text-sm text-mute">ডেলিভারি চার্জ {tk(dc)}। লাভ = কাস্টমার থেকে নেওয়া পণ্যের দাম − আপনার প্রাইস। ডেলিভারি চার্জ লাভে ধরা হয় না।</p>
            <button onClick={() => setTab("guide")} className="press mt-2 rounded-xl bg-orange px-3 py-2 text-xs font-bold text-white">নিয়ম দেখুন →</button>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {tiles.map(({ k, label, icon: Icon, badge }) => (
              <button key={k} onClick={() => setTab(k)} className="press relative rounded-2xl border border-border bg-white px-2 py-4 text-center shadow-sm">
                <span className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-teal-tint text-teal"><Icon size={22} /></span>
                <span className="text-[13px] font-bold leading-tight text-ink">{label}</span>
                {!!badge && <span className="absolute right-2 top-2 rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{badge}</span>}
              </button>
            ))}
          </div>
          <section className={box}>
            <h3 className="font-bold">গত ৭ দিনের বিক্রি</h3>
            <div className="mt-3 flex h-28 items-end gap-2">
              {week.map((w, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end text-[11px] text-mute" title={tk(w.sum)}>
                  <span className="block w-full rounded-t-md bg-teal" style={{ height: `${Math.max(3, Math.round((w.sum / weekMax) * 80))}%` }} />
                  {w.label}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === "products" && (
        <>
          <div className="mb-4">
            <h2 className="text-xl font-extrabold text-ink">সকল প্রোডাক্টস</h2>
            <p className="mt-1 text-sm text-mute">পাইকারি দামের ওপরে নিজের বিক্রয়মূল্য দিন। পার্থক্যটাই আপনার লাভ।</p>
            <label className="mt-3 flex items-center gap-2 rounded-2xl border border-border bg-white px-3 py-2.5">
              <Search size={17} className="text-mute" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="পণ্য খুঁজুন..." className="w-full bg-transparent text-sm outline-none" />
            </label>
          </div>
          {visible.length === 0 && <p className="py-8 text-center text-sm text-mute">কোনো পণ্য পাওয়া যায়নি।</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {visible.map((p) => {
              const img = productImage(p);
              const cur = myMap[p.product_id];
              return (
                <article key={p.product_id} className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                  <button onClick={() => setSheet(p)} className="block aspect-square w-full bg-teal-tint">
                    {img ? <img src={img} alt={productTitle(p)} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-mute"><Box size={36} /></div>}
                  </button>
                  <div className="p-3">
                    <h3 className="line-clamp-2 min-h-10 text-sm font-bold text-ink">{productTitle(p)}</h3>
                    <div className="mt-1 flex items-center justify-between text-sm">
                      <span className="text-mute">প্রাইস</span>
                      <b className="text-pink-600">{tk(p.wholesale)}</b>
                    </div>
                    {p.products?.current_price ? <p className="mt-1 text-[11px] text-mute">সাইটে বিক্রি হচ্ছে {tk(p.products.current_price)}</p> : null}
                    {cur != null && <p className="mt-1 text-[11px] font-bold text-emerald-700">✓ আপনার দাম {tk(cur)} · লাভ {tk(cur - Number(p.wholesale))}</p>}
                    <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
                      <button onClick={() => setSheet(p)} className="press rounded-xl bg-orange px-2 py-2.5 text-xs font-bold text-white">বিস্তারিত ও অর্ডার</button>
                      <button onClick={() => share(p)} aria-label="লিংক কপি" className="press rounded-xl border border-border bg-teal-tint px-3 text-teal"><Share2 size={15} /></button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {sheet && (
        <DsProductSheet
          product={sheet}
          currentSell={myMap[sheet.product_id]}
          busy={busy}
          deliveryCharge={dc}
          onClose={() => setSheet(null)}
          onShare={() => void share(sheet)}
          onSave={(sell) => void saveMine(sheet, sell)}
          onAdd={(sell, qty, variant) => void addFromSheet(sheet, sell, qty, variant)}
        />
      )}

      {tab === "mine" && (
        <section className={box}>
          <h2 className="mb-4 text-xl font-extrabold">মাই প্রোডাক্টস</h2>
          {myProducts.length === 0 ? (
            <p className="text-sm text-mute">এখনও কোনো পণ্য রাখেননি। সকল প্রোডাক্টস থেকে পণ্য ও দাম দিন।</p>
          ) : (
            myProducts.map((p) => (
              <div key={p.product_id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-3 last:border-0">
                <div className="min-w-0">
                  <p className="font-semibold">{productTitle(p)}</p>
                  <p className="text-sm text-mute">
                    বিক্রয় {tk(myMap[p.product_id])} · লাভ <b className="text-emerald-700">{tk(myMap[p.product_id] - Number(p.wholesale))}</b>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => share(p)} className={btnL + " flex items-center gap-1"}><Share2 size={14} /> লিংক</button>
                  <button onClick={() => { setLines([{ product_id: p.product_id, qty: "1", variant: "" }]); setTab("order"); }} className={btnL}>অর্ডার দিন</button>
                  <button disabled={busy} onClick={() => run(() => dsRpc("ds_set_my_product", { p_product: p.product_id, p_sell: null }), "সরানো হয়েছে")} className={btnL + " text-red-600"}>সরান</button>
                </div>
              </div>
            ))
          )}
          <p className="mt-4 text-xs text-mute">শেয়ার লিংক খুলে কাস্টমার নিজে নাম ঠিকানা দিয়ে অর্ডার করতে পারবে। অর্ডার আপনার নামে জমা হবে।</p>
        </section>
      )}

      {tab === "order" && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-white p-4">
            <h2 className="mb-1 text-lg font-extrabold text-ink">অর্ডার তালিকা</h2>
            {myProducts.length === 0 ? (
              <p className="text-sm text-mute">আগে সকল প্রোডাক্টস থেকে পণ্য যোগ করুন।</p>
            ) : (
              <>
                {lines.map((l, i) => {
                  const p = prodMap[l.product_id];
                  const img = p ? productImage(p) : null;
                  const set = (patch: Partial<Line>) => setLines(lines.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                  return (
                    <div key={i} className="flex gap-3 border-b border-border py-3 last:border-0">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-teal-tint">
                        {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-mute"><Box size={22} /></div>}
                      </div>
                      <div className="min-w-0 flex-1">
                        {p ? (
                          <>
                            <p className="text-sm font-bold text-ink">{productTitle(p)}</p>
                            <p className="text-xs text-mute">প্রাইস {tk(p.wholesale)} · বিক্রয় {tk(myMap[l.product_id] ?? 0)}</p>
                          </>
                        ) : (
                          <select className="input" value={l.product_id} onChange={(e) => set({ product_id: e.target.value })}>
                            <option value="">পণ্য বেছে নিন</option>
                            {myProducts.map((mp) => <option key={mp.product_id} value={mp.product_id}>{productTitle(mp)} — {tk(myMap[mp.product_id])}</option>)}
                          </select>
                        )}
                        <div className="mt-2 flex gap-2">
                          <input className="input w-20" type="number" inputMode="numeric" min={1} max={50} value={l.qty} onChange={(e) => set({ qty: e.target.value })} aria-label="পরিমাণ" />
                          <input className="input flex-1" placeholder="সাইজ/কালার" value={l.variant} onChange={(e) => set({ variant: e.target.value })} />
                        </div>
                      </div>
                      <button aria-label="মুছুন" className="self-start text-sm font-bold text-red-600" onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : [{ product_id: "", qty: "1", variant: "" }])}>✕</button>
                    </div>
                  );
                })}
                <button className={btnL + " mt-3"} onClick={() => setLines([...lines, { product_id: "", qty: "1", variant: "" }])}>+ আরেকটা পণ্য</button>
              </>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-border bg-white p-4">
            <h3 className="font-extrabold text-ink">কাস্টমারের তথ্য</h3>
            <input className="input" placeholder="কাস্টমারের নাম" value={cName} onChange={(e) => setCName(e.target.value)} />
            <input className="input" inputMode="numeric" maxLength={11} placeholder="কাস্টমারের মোবাইল" value={cMobile} onChange={(e) => setCMobile(e.target.value.replace(/\D/g, ""))} />
            <textarea className="input" rows={2} placeholder="পুরো ঠিকানা (গ্রাম/এলাকা, থানা, জেলা)" value={cAddr} onChange={(e) => setCAddr(e.target.value)} />
            <input className="input" placeholder="নোট (ঐচ্ছিক)" value={cNote} onChange={(e) => setCNote(e.target.value)} />
          </section>

          <section className="space-y-2 rounded-2xl border border-border bg-white p-4">
            <p className="mb-1 text-xs font-bold uppercase text-mute">অর্ডার সামারি</p>
            <Row label="আপনার প্রাইস (পণ্যের দাম)" value={tk(wholesaleTotal)} />
            <Row label="কাস্টমারের কাছ থেকে নেবেন (পণ্য)" value={tk(calc.sub)} />
            <Row label="ডেলিভারি চার্জ" value={tk(dc)} />
            <Row label="মোট (কাস্টমার দেবে)" value={tk(calc.total)} bold />
            <Row label="আপনার লাভ (ডেলিভারির পর)" value={tk(calc.profit)} green />
            <p className="text-[11px] text-mute">লাভ = কাস্টমারের কাছ থেকে নেওয়া পণ্যের দাম − আপনার প্রাইস। ডেলিভারি চার্জ লাভে ধরা হয় না।</p>
          </section>

          <p className="pt-1 text-xs font-bold uppercase text-mute">পেমেন্ট পদ্ধতি</p>
          <div className="flex items-start gap-2 rounded-xl bg-teal-tint p-3">
            <Truck size={16} className="mt-0.5 shrink-0 text-teal" />
            <p className="text-xs text-ink/80">ঢাকার ভিতরে: ২-৩ দিন · ঢাকার বাইরে: ৩-৫ দিন। ক্যাশ অন ডেলিভারিতে এখন কিছু দিতে হবে না।</p>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-orange bg-orange p-3.5 text-white shadow-md">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-white"><span className="h-2.5 w-2.5 rounded-full bg-white" /></span>
            <div>
              <div className="flex items-center gap-1.5 text-[14px] font-extrabold"><Banknote size={16} /> ক্যাশ অন ডেলিভারি</div>
              <div className="mt-0.5 text-[12px] text-white/90">পণ্য হাতে পেয়ে সব টাকা দিন</div>
            </div>
          </div>
          <div className="rounded-xl border border-teal/30 bg-teal-tint p-3 text-sm text-ink">পণ্য হাতে পেয়ে {tk(calc.total)} (পণ্য + ডেলিভারি চার্জ) ক্যাশে দিতে হবে।</div>
          <button className="press w-full rounded-2xl bg-orange py-4 text-base font-extrabold text-white shadow-md disabled:opacity-60" disabled={busy || !settings?.enabled} onClick={confirmOrder}>
            অর্ডার কনফার্ম করুন
          </button>
        </div>
      )}

      {tab === "orders" && (
        <>
          <div className="mb-3 flex gap-2 overflow-x-auto">
            {["all", "Pending", "Confirmed", "Shipped", "Delivered", "Cancelled", "Returned"].map((f) => (
              <button key={f} onClick={() => setOfilter(f)} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold ${ofilter === f ? "border-teal bg-teal text-white" : "border-border bg-white text-ink"}`}>
                {f === "all" ? "সব" : DS_STATUS_BN[f as DsOrderStatus]}
              </button>
            ))}
          </div>
          {shownOrders.length === 0 && <p className="rounded-2xl border border-border bg-white p-6 text-center text-sm text-mute">এই ফিল্টারে কোনো অর্ডার নেই।</p>}
          {shownOrders.map((o) => (
            <button key={o.id} onClick={() => { setDetail(o); setTab("detail"); }} className="press mb-3 block w-full rounded-2xl border border-border bg-white p-4 text-left shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold text-ink">{o.order_no}</p>
                  <p className="text-sm text-mute">{o.customer_name} · {o.customer_mobile}</p>
                  <p className="text-xs text-mute">{fmtDT(o.created_at)}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${statusClass(o.status)}`}>{DS_STATUS_BN[o.status]}</span>
              </div>
              <ul className="mt-2 text-xs text-mute">
                {(o.ds_order_items ?? []).map((it) => <li key={it.id}>{it.product_name}{it.variant_note ? ` (${it.variant_note})` : ""} × {it.qty}</li>)}
              </ul>
              <div className="mt-2 flex justify-between text-sm"><span>মোট {tk(Number(o.subtotal) + Number(o.delivery_charge))}</span><b className="text-emerald-700">লাভ {tk(o.profit)}</b></div>
            </button>
          ))}
        </>
      )}

      {tab === "detail" && detail && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">{detail.order_no}</h2>
              <span className={`rounded-full px-2 py-1 text-xs font-bold ${statusClass(detail.status)}`}>{DS_STATUS_BN[detail.status]}</span>
            </div>
            <p className="text-xs text-mute">{fmtDT(detail.created_at)} · {detail.source === "link" ? "লিংক থেকে" : "আপনার দেওয়া"}</p>
            {STEPS.includes(detail.status) ? (
              <ol className="mt-3 space-y-1">
                {STEPS.map((st, i) => {
                  const done = i <= STEPS.indexOf(detail.status);
                  return (
                    <li key={st} className={`flex items-center gap-2 text-sm ${done ? "font-bold text-ink" : "text-mute"}`}>
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs text-white ${done ? "bg-emerald-600" : "bg-slate-300"}`}>{done ? "✓" : i + 1}</span>
                      {DS_STATUS_BN[st]}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-red-600">এই অর্ডারটি {DS_STATUS_BN[detail.status]}।</p>
            )}
            {detail.admin_note && <p className="mt-3 rounded-lg bg-teal-tint p-2 text-xs text-ink">নোট: {detail.admin_note}</p>}
          </section>
          <section className="rounded-2xl border border-border bg-white p-4 text-sm">
            <h3 className="font-extrabold">কাস্টমার</h3>
            <p className="mt-1">{detail.customer_name} · {detail.customer_mobile}</p>
            <p className="text-mute">{detail.address}</p>
            <a className="press mt-3 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white" target="_blank" rel="noreferrer" href={`https://wa.me/88${detail.customer_mobile}?text=${encodeURIComponent(`আস্সালামু আলাইকুম ${detail.customer_name}, আপনার অর্ডার ${detail.order_no} সম্পর্কে।`)}`}>
              WhatsApp এ মেসেজ
            </a>
          </section>
          <section className="space-y-2 rounded-2xl border border-border bg-white p-4">
            <h3 className="font-extrabold">পণ্য ও হিসাব</h3>
            {(detail.ds_order_items ?? []).map((it) => (
              <div key={it.id} className="border-b border-border pb-2 text-sm last:border-0">
                {it.product_name}{it.variant_note ? ` (${it.variant_note})` : ""} × {it.qty}
                <p className="text-xs text-mute">প্রাইস {tk(it.wholesale)} · বিক্রয় {tk(it.sell)}</p>
              </div>
            ))}
            <Row label="আপনার প্রাইস (পণ্যের দাম)" value={tk(detail.wholesale_total)} />
            <Row label="কাস্টমারের কাছ থেকে (পণ্য)" value={tk(detail.subtotal)} />
            <Row label="ডেলিভারি চার্জ" value={tk(detail.delivery_charge)} />
            <Row label="মোট (কাস্টমার দেবে)" value={tk(Number(detail.subtotal) + Number(detail.delivery_charge))} bold />
            <Row label="আপনার লাভ" value={tk(detail.profit)} green />
            <p className="text-[11px] text-mute">{detail.status === "Delivered" ? "লাভ আপনার ব্যালেন্সে জমা হয়েছে।" : detail.status === "Cancelled" || detail.status === "Returned" ? "বাতিল বা ফেরত, লাভ জমা হবে না।" : "ডেলিভারি হলে লাভ ব্যালেন্সে জমা হবে।"}</p>
          </section>
        </div>
      )}

      {tab === "guide" && (
        <div className="space-y-4">
          <section className={box}>
            <h2 className="mb-2 text-lg font-extrabold">কীভাবে কাজ করবেন</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-ink">
              <li>সকল প্রোডাক্টস থেকে পণ্য বেছে সাইজ, পরিমাণ ও বিক্রয়-মূল্য দিন।</li>
              <li>অর্ডার তালিকায় কাস্টমারের নাম, মোবাইল ও ঠিকানা দিন।</li>
              <li>অর্ডার কনফার্ম করুন। আমরা প্যাকেট করে কুরিয়ারে পাঠাই।</li>
              <li>ডেলিভারি হলে আপনার লাভ ব্যালেন্সে জমা হয়।</li>
            </ol>
          </section>
          <section className={box + " space-y-2"}>
            <h2 className="text-lg font-extrabold">হিসাবের নিয়ম</h2>
            <Row label="ডেলিভারি চার্জ" value={tk(dc)} />
            <Row label="উদাহরণ: প্রাইস ৳350, কাস্টমার থেকে ৳500" value="লাভ ৳150" />
            <Row label="কাস্টমার দেবে" value={tk(500 + dc)} bold />
            <p className="text-xs text-mute">ডেলিভারি চার্জ কাস্টমার দেয়, লাভে ধরা হয় না। সর্বনিম্ন উইথড্র {tk(settings?.min_withdraw ?? 0)}।</p>
          </section>
          <section className={box}>
            <h2 className="mb-2 text-lg font-extrabold">সাধারণ জিজ্ঞাসা</h2>
            <details className="border-b border-border py-2"><summary className="cursor-pointer font-bold">লাভ কখন পাব?</summary><p className="mt-1 text-sm text-mute">অর্ডার ডেলিভার্ড হলে লাভ ব্যালেন্সে জমা হয়। বাতিল বা ফেরত হলে জমা হয় না।</p></details>
            <details className="border-b border-border py-2"><summary className="cursor-pointer font-bold">বিক্রয়-মূল্য কত রাখব?</summary><p className="mt-1 text-sm text-mute">পাইকারি প্রাইসের চেয়ে কম রাখা যাবে না। সাইটের বিক্রয় মূল্য আইডিয়ার জন্য দেখানো আছে।</p></details>
            <details className="py-2"><summary className="cursor-pointer font-bold">টাকা কীভাবে তুলব?</summary><p className="mt-1 text-sm text-mute">ব্যালেন্স ও উইথড্র থেকে bKash, Nagad বা Rocket নম্বর দিয়ে অনুরোধ করুন।</p></details>
          </section>
        </div>
      )}

      {tab === "resellers" && <DsResellers />}

      {tab === "earn" && (
        <>
          <section className={box + " mb-4"}>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Wallet /></div>
              <div>
                <p className="text-sm text-slate-500">Available balance</p>
                <p className="text-3xl font-extrabold">{tk(me.balance)}</p>
              </div>
            </div>
            <h3 className="mb-2 mt-5 font-bold">টাকা তোলার অনুরোধ</h3>
            <p className="mb-3 text-xs text-slate-500">সর্বনিম্ন {tk(settings?.min_withdraw ?? 0)}। অনুরোধ করলেই টাকা ব্যালেন্স থেকে আটকে যাবে। বাতিল হলে ফেরত আসবে।</p>
            {settings?.withdraw_note && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">{settings.withdraw_note}</p>}
            <div className="grid gap-2 sm:grid-cols-3">
              <select className={inp} value={wMethod} onChange={(e) => setWMethod(e.target.value)}>
                <option>bKash</option>
                <option>Nagad</option>
                <option>Rocket</option>
              </select>
              <input className={inp} inputMode="numeric" maxLength={11} placeholder="নম্বর 01XXXXXXXXX" value={wAcc} onChange={(e) => setWAcc(e.target.value.replace(/\D/g, ""))} />
              <input className={inp} type="number" inputMode="decimal" placeholder="পরিমাণ ৳" value={wAmt} onChange={(e) => setWAmt(e.target.value)} />
            </div>
            <button
              className={btnG + " mt-3"}
              disabled={busy}
              onClick={async () => {
                const ok = await run(() => dsRpc("ds_request_withdrawal", { p_method: wMethod, p_account: wAcc, p_amount: Number(wAmt) }), "অনুরোধ জমা হয়েছে");
                if (ok) {
                  setWAcc("");
                  setWAmt("");
                }
              }}
            >
              Request Withdrawal
            </button>
          </section>

          <section className={box + " mb-4"}>
            <h3 className="mb-2 font-bold">উত্তোলনের অনুরোধ</h3>
            {wds.length === 0 && <p className="text-sm text-slate-500">নেই</p>}
            {wds.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-2 border-b py-2 text-sm last:border-0">
                <span>
                  W{w.id} · {w.method} {w.account}
                  <br />
                  <span className="text-xs text-slate-500">{tk(w.amount)} · {fmtDT(w.created_at)}{w.note ? ` · ${w.note}` : ""}</span>
                </span>
                <span className={`rounded-full px-2 py-1 text-xs font-bold ${statusClass(w.status)}`}>{w.status}</span>
              </div>
            ))}
          </section>

          <section className={box}>
            <h3 className="mb-2 font-bold">লেনদেনের খাতা</h3>
            {ledger.length === 0 && <p className="text-sm text-slate-500">নেই</p>}
            {ledger.map((l) => (
              <div key={l.id} className="flex items-start justify-between gap-2 border-b py-2 text-sm last:border-0">
                <span>
                  <b>{l.type === "Profit" ? "লাভ জমা" : l.type === "Withdraw hold" ? "উত্তোলন (আটকানো)" : l.type === "Withdraw refund" ? "উত্তোলন ফেরত" : l.type}</b>
                  <br />
                  <span className="text-xs text-slate-500">{l.ref} {l.note} · {fmtDT(l.created_at)}</span>
                </span>
                <span className="text-right">
                  <b className={l.amount < 0 ? "text-red-600" : "text-emerald-700"}>{l.amount < 0 ? "−" : "+"}{tk(Math.abs(l.amount))}</b>
                  <br />
                  <span className="text-xs text-slate-500">ব্যালেন্স {tk(l.balance_after)}</span>
                </span>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
