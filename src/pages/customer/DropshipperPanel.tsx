import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import KycForm from "../../components/KycForm";
import DsResellers from "../../components/DsResellers";
import DsGuest from "../../components/dropship/DsGuest";
import { DsHome, DsList, DsProductView, Social } from "../../components/dropship/DsShop";
import { Customer, DsBalance, DsCart, DsDash, DsOrders, Line } from "../../components/dropship/DsAccount";
import { FULL_SELECT, Img, NavItem, Prod, Shell } from "../../components/dropship/ui";
import { notifyDsOrder } from "../../services/dsNotify";
import { kycErr } from "../../services/kycService";
import { useToast } from "../../contexts/ToastContext";
import { useAuth } from "../../contexts/AuthContext";
import { getTheme, setTheme } from "../../utils/theme";
import {
  DS_STATUS_BN, DsLedger, DsMy, DsOrder, DsPartner, DsSettings, DsWithdrawal,
  PRODUCT_SELECT, copyText, dsErr, dsRpc, productTitle, shareLink, tk
} from "../../services/dropshipService";

const PHONE = import.meta.env.VITE_PHONE_NUMBER;
const WHATSAPP = import.meta.env.VITE_WHATSAPP_NUMBER;

const GUEST_NAV: NavItem[] = [
  { k: "home", icon: "🏠", label: "হোম" },
  { k: "login", icon: "➡️", label: "লগইন" },
  { k: "register", icon: "👤", label: "রেজিস্ট্রেশন" },
  { k: "contact", icon: "📞", label: "যোগাযোগ" }
];
const USER_NAV: NavItem[] = [
  { k: "home", icon: "🏠", label: "হোম" },
  { k: "products", icon: "📁", label: "প্রোডাক্ট" },
  { k: "orders", icon: "📋", label: "অর্ডার" },
  { k: "inbox", icon: "🔔", label: "ইনবক্স" }
];

const EMPTY: Customer = { name: "", mobile: "", address: "", note: "" };

function readFavs(id: string): string[] {
  try {
    return JSON.parse(localStorage.getItem("jh_ds_fav_" + id) || "[]");
  } catch {
    return [];
  }
}

export default function DropshipperPanel() {
  const { showToast } = useToast();
  const { signOut, refreshCustomer } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const view = params.get("v") || "home";
  const arg = params.get("a") || "";

  const [ready, setReady] = useState(false);
  const [logged, setLogged] = useState(false);
  const [me, setMe] = useState<(DsPartner & { reject_reason?: string | null }) | null>(null);
  const [settings, setSettings] = useState<DsSettings | null>(null);
  const [products, setProducts] = useState<Prod[]>([]);
  const [mine, setMine] = useState<DsMy[]>([]);
  const [orders, setOrders] = useState<DsOrder[]>([]);
  const [ledger, setLedger] = useState<DsLedger[]>([]);
  const [wds, setWds] = useState<DsWithdrawal[]>([]);
  const [social, setSocial] = useState<Social>({});
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [cust, setCust] = useState<Customer>(EMPTY);
  const [favs, setFavs] = useState<string[]>([]);

  const go = useCallback(
    (v: string, a?: string) => {
      setParams(a ? { v, a } : { v });
      setMenu(false);
      window.scrollTo(0, 0);
    },
    [setParams]
  );

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setLogged(false);
      setMe(null);
      setReady(true);
      return;
    }
    setLogged(true);
    const { data: p } = await supabase.from("ds_partners").select("*").eq("user_id", session.user.id).maybeSingle();
    setMe((p as DsPartner) ?? null);
    if (p && (p as DsPartner).status === "Approved") {
      const pid = (p as DsPartner).id;
      setFavs(readFavs(pid));
      const [s, full, my, o, l, w, st] = await Promise.all([
        supabase.from("ds_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("ds_products").select(FULL_SELECT).eq("is_active", true),
        supabase.from("ds_my_products").select("*").eq("partner_id", pid),
        supabase.from("ds_orders").select("*,ds_order_items(*)").eq("partner_id", pid).order("id", { ascending: false }).limit(100),
        supabase.from("ds_ledger").select("*").eq("partner_id", pid).order("id", { ascending: false }).limit(100),
        supabase.from("ds_withdrawals").select("*").eq("partner_id", pid).order("id", { ascending: false }).limit(50),
        supabase.from("store_settings").select("phone,facebook_url,youtube_url,telegram_url").eq("id", 1).maybeSingle()
      ]);
      // ক্যাটাগরি/স্টকসহ আনা না গেলে আগের সাধারণ তালিকা
      let rows: unknown = full.data;
      if (full.error) rows = (await supabase.from("ds_products").select(PRODUCT_SELECT).eq("is_active", true)).data;
      setSettings((s.data as DsSettings) ?? null);
      setProducts((rows ?? []) as Prod[]);
      setMine((my.data ?? []) as DsMy[]);
      setOrders((o.data ?? []) as DsOrder[]);
      setLedger((l.data ?? []) as DsLedger[]);
      setWds((w.data ?? []) as DsWithdrawal[]);
      setSocial({ phone: st.data?.phone, facebook: st.data?.facebook_url, youtube: st.data?.youtube_url, telegram: st.data?.telegram_url });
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

  const prices: Record<string, number> = {};
  mine.forEach((x) => (prices[x.product_id] = Number(x.sell_price)));
  const prods: Record<string, Prod> = {};
  products.forEach((x) => (prods[x.product_id] = x));

  async function share(p: Prod) {
    if (!me) return;
    const ok = await copyText(shareLink(me.code, p.product_id));
    showToast(ok ? "লিংক কপি হয়েছে" : "কপি করা গেল না", ok ? "success" : "error");
  }

  function toggleFav(id: string) {
    if (!me) return;
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    setFavs(next);
    try {
      localStorage.setItem("jh_ds_fav_" + me.id, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  const savePrice = (id: string, sell: number | null, msg: string) => run(() => dsRpc("ds_set_my_product", { p_product: id, p_sell: sell }), msg);

  async function addLine(p: Prod, sell: number, qty: number, variant: string, checkout: boolean) {
    if (!(await savePrice(p.product_id, sell, "অর্ডার তালিকায় যোগ হয়েছে"))) return;
    setLines((prev) => [...prev, { product_id: p.product_id, qty, variant }]);
    go(checkout ? "cart" : "products");
  }

  async function submitOrder() {
    const valid = lines.filter((l) => prods[l.product_id]);
    const items = valid.map((l) => ({ product_id: l.product_id, qty: l.qty, variant_note: l.variant }));
    const sub = valid.reduce((s, l) => s + (prices[l.product_id] ?? 0) * l.qty, 0);
    const profit = valid.reduce((s, l) => s + ((prices[l.product_id] ?? 0) - Number(prods[l.product_id].wholesale)) * l.qty, 0);
    const delivery = Number(settings?.delivery_charge ?? 0);
    const payload = {
      partner: me?.name ?? "",
      partner_mobile: me?.mobile ?? "",
      customer: cust.name,
      mobile: cust.mobile,
      address: cust.address,
      note: cust.note,
      items: valid.map((l) => ({ name: productTitle(prods[l.product_id]), variant: l.variant, qty: l.qty, sell: prices[l.product_id] ?? 0 })),
      subtotal: sub,
      delivery,
      total: sub + delivery,
      profit
    };
    const ok = await run(() => dsRpc("ds_place_order", { p_items: items, p_name: cust.name, p_mobile: cust.mobile, p_address: cust.address, p_note: cust.note }), "অর্ডার জমা হয়েছে");
    if (ok) {
      void notifyDsOrder(payload);
      setLines([]);
      setCust(EMPTY);
      go("orders");
    }
  }

  async function logout() {
    await signOut();
    setLines([]);
    await load();
    go("home");
  }

  if (!ready) return <div className="p-8 text-center text-sm text-slate-500">লোড হচ্ছে…</div>;

  const approved = !!me && me.status === "Approved";
  const menuItems = (
    <>
      {approved && <button type="button" onClick={() => go("balance")}>💰 ব্যালেন্স · {tk(me!.balance)}</button>}
      {approved && <button type="button" onClick={() => go("mine")}>🏷️ আমার প্রোডাক্ট</button>}
      {approved && <button type="button" onClick={() => go("resellers")}>👥 আমার রিসেলার</button>}
      {logged && <button type="button" onClick={() => void logout()}>লগআউট</button>}
      <button type="button" onClick={() => navigate("/")}>🛍️ মূল শপে যান</button>
      <button type="button" onClick={() => setTheme(getTheme() === "dark" ? "light" : "dark")}>থিম বদলান (লাইট/ডার্ক)</button>
    </>
  );

  const shell = (nav: NavItem[], body: React.ReactNode, right?: React.ReactNode) => (
    <Shell nav={nav} active={["product", "top", "favs"].includes(view) ? "products" : view} onNav={(k) => go(k)} menu={menuItems} menuOpen={menu} onMenu={() => setMenu(!menu)} right={right}>
      {view !== "home" && logged && approved && (
        <button type="button" className="btn o s" style={{ marginBottom: 10 }} onClick={() => go("home")}>← হোম</button>
      )}
      {body}
    </Shell>
  );

  if (!logged)
    return shell(
      GUEST_NAV,
      <DsGuest view={view} go={go} onAuthed={async () => { await refreshCustomer(); await load(); }} />
    );

  if (!me)
    return shell(
      USER_NAV,
      <div className="card">
        <h2>ড্রপশিপার হওয়ার আবেদন</h2>
        <p className="mut">অ্যাডমিন অনুমোদন দিলে পুরো প্যানেল খুলবে।</p>
        <KycForm kind="dropship" busy={busy} inpClass="" btnClass="btn" ghostClass="btn o" onError={(m) => showToast(m, "error")} onSubmit={(k) => run(() => dsRpc("ds_apply2", { p: k }), "আবেদন জমা হয়েছে")} />
      </div>
    );

  if (!approved)
    return shell(
      USER_NAV,
      <div className="card" style={{ textAlign: "center" }}>
        <div style={{ fontSize: 54 }}>{me.status === "Pending" ? "⏳" : "⛔"}</div>
        <h2>
          {me.status === "Pending" ? "আপনার অ্যাকাউন্ট রিভিউতে আছে" : me.status === "Suspended" ? "অ্যাকাউন্ট সাময়িক বন্ধ" : "আবেদন গ্রহণ করা হয়নি"}
        </h2>
        <p className="mut">{me.status === "Pending" ? "অ্যাডমিন অনুমোদন দিলে পূর্ণ প্যানেল খুলবে।" : me.reject_reason || "অ্যাডমিনের সাথে যোগাযোগ করুন।"}</p>
      </div>
    );

  const list = (mode: "products" | "top" | "favs") => (
    <DsList key={mode} mode={mode} products={products} orders={orders} favs={favs} autoFocus={arg === "focus"} onOpen={(id) => go("product", id)} onShare={(p) => void share(p)} onFav={toggleFav} />
  );

  let body: React.ReactNode;
  if (view === "products" || view === "top" || view === "favs") body = list(view);
  else if (view === "product" && prods[arg]) {
    const p = prods[arg];
    body = (
      <DsProductView
        key={arg}
        p={p}
        mySell={prices[arg]}
        fav={favs.includes(arg)}
        busy={busy}
        onFav={() => toggleFav(arg)}
        onShare={() => void share(p)}
        onSave={(sell) => void savePrice(arg, sell, "দাম সংরক্ষিত")}
        onAdd={(sell, qty, variant, checkout) => void addLine(p, sell, qty, variant, checkout)}
      />
    );
  } else if (view === "cart")
    body = <DsCart lines={lines} prods={prods} prices={prices} settings={settings} busy={busy} cust={cust} setCust={setCust} onRemove={(i) => setLines(lines.filter((_, j) => j !== i))} onMore={() => go("products")} onSubmit={() => void submitOrder()} />;
  else if (view === "orders") body = <DsOrders key={arg} orders={orders} initial={arg} />;
  else if (view === "dash") body = <DsDash orders={orders} />;
  else if (view === "balance")
    body = <DsBalance balance={me.balance} orders={orders} wds={wds} ledger={ledger} settings={settings} busy={busy} onWithdraw={(m, a, amt) => run(() => dsRpc("ds_request_withdrawal", { p_method: m, p_account: a, p_amount: amt }), "অনুরোধ জমা হয়েছে")} />;
  else if (view === "resellers") body = <DsResellers />;
  else if (view === "mine") {
    const own = products.filter((p) => prices[p.product_id] != null);
    body = (
      <div className="card">
        <h2>আমার প্রোডাক্ট</h2>
        {!own.length && <p className="mut">এখনও কোনো পণ্য যোগ করেননি।</p>}
        {own.map((p) => (
          <div key={p.product_id} className="item">
            <div style={{ width: 64, float: "right" }}><Img p={p} /></div>
            <b>{productTitle(p)}</b>
            <p>বিক্রয় {tk(prices[p.product_id])} · লাভ {tk(prices[p.product_id] - Number(p.wholesale))}</p>
            <div className="row">
              <button type="button" className="btn s" onClick={() => go("product", p.product_id)}>অর্ডার / দাম</button>
              <button type="button" className="btn o s" onClick={() => void share(p)}>লিংক কপি</button>
              <button type="button" className="btn r s" disabled={busy} onClick={() => void savePrice(p.product_id, null, "সরানো হয়েছে")}>সরান</button>
            </div>
          </div>
        ))}
      </div>
    );
  } else if (view === "inbox")
    body = (
      <div className="card">
        <h2>ইনবক্স</h2>
        {settings?.notice && <div className="item">📢 {settings.notice}</div>}
        {orders.slice(0, 20).map((o) => (
          <div key={o.id} className="item">🔔 {o.order_no}: {DS_STATUS_BN[o.status]}{o.admin_note ? ` · ${o.admin_note}` : ""}</div>
        ))}
        {!settings?.notice && !orders.length && <p className="mut">কোনো বার্তা নেই।</p>}
      </div>
    );
  else if (view === "support")
    body = (
      <div className="card">
        <h2>সাপোর্ট সেন্টার</h2>
        {(social.phone || PHONE) && <p>হটলাইন: <a href={`tel:${social.phone || PHONE}`}><b>{social.phone || PHONE}</b></a></p>}
        {WHATSAPP && <a className="btn g" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">WhatsApp করুন</a>}
      </div>
    );
  else body = <DsHome notice={settings?.notice ?? ""} orders={orders} social={social} go={go} />;

  return shell(
    USER_NAV,
    <>
      {settings && !settings.enabled && <div className="warn">ড্রপশিপিং এখন সাময়িক বন্ধ আছে। নতুন অর্ডার নেওয়া যাবে না।</div>}
      {body}
    </>,
    <button type="button" className="pill" onClick={() => go("balance")}>৳ ব্যালেন্স</button>
  );
}
