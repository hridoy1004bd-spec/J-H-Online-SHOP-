import React, { useState } from "react";
import {
  DS_STATUS_BN, DsLedger, DsOrder, DsOrderStatus, DsSettings, DsWithdrawal, fmtDT, productTitle, tk
} from "../../services/dropshipService";
import { Badge, Prod } from "./ui";

export interface Line {
  product_id: string;
  qty: number;
  variant: string;
}

export interface Customer {
  name: string;
  mobile: string;
  address: string;
  note: string;
}

interface CartProps {
  lines: Line[];
  prods: Record<string, Prod>;
  prices: Record<string, number>;
  settings: DsSettings | null;
  busy: boolean;
  cust: Customer;
  setCust: (c: Customer) => void;
  onRemove: (i: number) => void;
  onMore: () => void;
  onSubmit: () => void;
}

export function DsCart({ lines, prods, prices, settings, busy, cust, setCust, onRemove, onMore, onSubmit }: CartProps) {
  const valid = lines.filter((l) => prods[l.product_id]);
  const sub = valid.reduce((s, l) => s + (prices[l.product_id] ?? 0) * l.qty, 0);
  const profit = valid.reduce((s, l) => s + ((prices[l.product_id] ?? 0) - Number(prods[l.product_id].wholesale)) * l.qty, 0);
  const delivery = Number(settings?.delivery_charge ?? 0);
  const set = (k: keyof Customer, v: string) => setCust({ ...cust, [k]: v });
  return (
    <>
      <div className="sec">অর্ডার তালিকা</div>
      <div className="card">
        {!valid.length && <p className="mut">তালিকা খালি। পণ্য বেছে অর্ডার তৈরি করুন।</p>}
        {lines.map((l, i) =>
          prods[l.product_id] ? (
            <div key={i} className="item">
              <b>{productTitle(prods[l.product_id])}</b>
              <p>
                {l.variant && `${l.variant} · `}× {l.qty} · {tk((prices[l.product_id] ?? 0) * l.qty)}
              </p>
              <button type="button" className="btn r s" onClick={() => onRemove(i)}>সরান</button>
            </div>
          ) : null
        )}
        <button type="button" className="btn o" style={{ marginTop: 8 }} onClick={onMore}>+ আরও পণ্য</button>
      </div>
      {valid.length > 0 && (
        <form className="card" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
          <h2>কাস্টমারের তথ্য</h2>
          <label className="l" htmlFor="cn">কাস্টমারের নাম</label>
          <input id="cn" value={cust.name} onChange={(e) => set("name", e.target.value)} />
          <label className="l" htmlFor="cm">কাস্টমারের মোবাইল</label>
          <input id="cm" inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" value={cust.mobile} onChange={(e) => set("mobile", e.target.value.replace(/\D/g, ""))} />
          <label className="l" htmlFor="ca">ডেলিভারি ঠিকানা</label>
          <textarea id="ca" rows={2} value={cust.address} onChange={(e) => set("address", e.target.value)} />
          <label className="l" htmlFor="cno">নোট (ঐচ্ছিক)</label>
          <input id="cno" value={cust.note} onChange={(e) => set("note", e.target.value)} />
          <div className="item" style={{ marginTop: 10 }}>
            <p>পণ্যের দাম: <b>{tk(sub)}</b></p>
            <p>ডেলিভারি চার্জ: <b>{tk(delivery)}</b></p>
            <p>কাস্টমার দেবে: <b>{tk(sub + delivery)}</b></p>
            <p style={{ color: "var(--ok)" }}>আপনার লাভ (ডেলিভারির পর): <b>{tk(profit)}</b></p>
          </div>
          <button className="btn g" style={{ marginTop: 10 }} disabled={busy || !settings?.enabled}>অর্ডার জমা দিন</button>
        </form>
      )}
    </>
  );
}

const FILTERS: (DsOrderStatus | "all")[] = ["all", "Pending", "Confirmed", "Shipped", "Delivered", "Cancelled", "Returned"];

export function DsOrders({ orders, initial }: { orders: DsOrder[]; initial: string }) {
  const [flt, setFlt] = useState<string>(initial || "all");
  const list = orders.filter((o) => flt === "all" || o.status === flt);
  return (
    <>
      <div className="chips">
        {FILTERS.map((f) => (
          <button type="button" key={f} className={flt === f ? "on" : ""} onClick={() => setFlt(f)}>
            {f === "all" ? "সব" : DS_STATUS_BN[f]}
          </button>
        ))}
      </div>
      <div className="card">
        {!list.length && <p className="mut" style={{ textAlign: "center" }}>কোনো অর্ডার নেই।</p>}
        {list.map((o) => (
          <div key={o.id} className="item">
            <b>{o.order_no}</b> <Badge s={o.status} label={DS_STATUS_BN[o.status]} />
            <p>{o.customer_name} · {o.customer_mobile} · {o.address}</p>
            <p>{fmtDT(o.created_at)} · {o.source === "link" ? "লিংক থেকে" : "আপনার দেওয়া"}</p>
            {(o.ds_order_items ?? []).map((it) => (
              <p key={it.id}>{it.product_name}{it.variant_note ? ` (${it.variant_note})` : ""} × {it.qty}</p>
            ))}
            <p>মোট {tk(Number(o.subtotal) + Number(o.delivery_charge))} · লাভ <b style={{ color: "var(--ok)" }}>{tk(o.profit)}</b></p>
            {o.admin_note && <p>নোট: {o.admin_note}</p>}
          </div>
        ))}
      </div>
    </>
  );
}

export function DsDash({ orders }: { orders: DsOrder[] }) {
  const n = (s: DsOrderStatus) => orders.filter((o) => o.status === s).length;
  const done = orders.filter((o) => o.status === "Delivered");
  const stats: [string, string | number][] = [
    ["মোট অর্ডার", orders.length],
    ["পেন্ডিং", n("Pending")],
    ["সম্পন্ন", done.length],
    ["বাতিল", n("Cancelled")],
    ["মোট বিক্রি", tk(done.reduce((s, o) => s + Number(o.subtotal), 0))],
    ["মোট আয়", tk(done.reduce((s, o) => s + Number(o.profit), 0))]
  ];
  return (
    <div className="stat">
      {stats.map(([l, v]) => (
        <div key={l}><b>{v}</b><span>{l}</span></div>
      ))}
    </div>
  );
}

const LEDGER_BN: Record<string, string> = { Profit: "লাভ জমা", "Withdraw hold": "উত্তোলন (আটকানো)", "Withdraw refund": "উত্তোলন ফেরত" };
const WD_BN: Record<string, string> = { Pending: "অনুরোধ", Paid: "পরিশোধিত", Rejected: "প্রত্যাখ্যাত" };

interface BalanceProps {
  balance: number;
  orders: DsOrder[];
  wds: DsWithdrawal[];
  ledger: DsLedger[];
  settings: DsSettings | null;
  busy: boolean;
  onWithdraw: (method: string, account: string, amount: number) => Promise<boolean>;
}

export function DsBalance({ balance, orders, wds, ledger, settings, busy, onWithdraw }: BalanceProps) {
  const [method, setMethod] = useState("bKash");
  const [acc, setAcc] = useState("");
  const [amt, setAmt] = useState("");
  const pending = orders.filter((o) => ["Pending", "Confirmed", "Shipped"].includes(o.status)).reduce((s, o) => s + Number(o.profit), 0);
  const earned = orders.filter((o) => o.status === "Delivered").reduce((s, o) => s + Number(o.profit), 0);
  const paid = wds.filter((w) => w.status === "Paid").reduce((s, w) => s + Number(w.amount), 0);
  return (
    <>
      <div className="stat">
        <div><b>{tk(balance)}</b><span>উত্তোলনযোগ্য</span></div>
        <div><b>{tk(pending)}</b><span>পেন্ডিং আয়</span></div>
        <div><b>{tk(earned)}</b><span>মোট আয়</span></div>
        <div><b>{tk(paid)}</b><span>উত্তোলিত</span></div>
      </div>
      <form
        className="card"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await onWithdraw(method, acc, Number(amt))) { setAcc(""); setAmt(""); }
        }}
      >
        <h2>উইথড্র রিকোয়েস্ট</h2>
        {settings?.withdraw_note && <div className="warn">{settings.withdraw_note}</div>}
        <label className="l" htmlFor="wa">পরিমাণ (সর্বনিম্ন {tk(settings?.min_withdraw ?? 0)})</label>
        <input id="wa" type="number" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} />
        <label className="l" htmlFor="wm">মাধ্যম</label>
        <select id="wm" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option>bKash</option><option>Nagad</option><option>Rocket</option>
        </select>
        <label className="l" htmlFor="wn">নম্বর</label>
        <input id="wn" inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" value={acc} onChange={(e) => setAcc(e.target.value.replace(/\D/g, ""))} />
        <button className="btn" style={{ marginTop: 12 }} disabled={busy}>রিকোয়েস্ট পাঠান</button>
      </form>
      <div className="card">
        <b>উইথড্র ইতিহাস</b>
        {!wds.length && <p className="mut">কোনো রিকোয়েস্ট নেই।</p>}
        {wds.map((w) => (
          <div key={w.id} className="item">
            {tk(w.amount)} · {w.method} {w.account} <Badge s={w.status} label={WD_BN[w.status] ?? w.status} />
            <p>{fmtDT(w.created_at)}{w.note ? ` · ${w.note}` : ""}</p>
          </div>
        ))}
      </div>
      <div className="card">
        <b>লেনদেনের খাতা</b>
        {!ledger.length && <p className="mut">নেই</p>}
        {ledger.map((l) => (
          <div key={l.id} className="item">
            <b>{LEDGER_BN[l.type] ?? l.type}</b> {l.amount < 0 ? "−" : "+"}{tk(Math.abs(l.amount))}
            <p>{l.ref} {l.note} · {fmtDT(l.created_at)} · ব্যালেন্স {tk(l.balance_after)}</p>
          </div>
        ))}
      </div>
    </>
  );
}
