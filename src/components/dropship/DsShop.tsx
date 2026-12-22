import React, { useState } from "react";
import { DsOrder, productTitle, tk } from "../../services/dropshipService";
import { category, Img, Prod, ProductTile, stockOf, Tile } from "./ui";

export interface Social {
  phone?: string | null;
  facebook?: string | null;
  youtube?: string | null;
  telegram?: string | null;
}

export function DsHome({ notice, orders, social, go }: { notice: string; orders: DsOrder[]; social: Social; go: (v: string, extra?: string) => void }) {
  const link = (url: string | null | undefined, bg: string, icon: string, label: string) =>
    url ? (
      <a href={url} target="_blank" rel="noreferrer">
        <i style={{ background: bg }}>{icon}</i>
        {label}
      </a>
    ) : null;
  return (
    <>
      <div className="banner">
        <b>J H Online SHOP ড্রপশিপিং</b>পাইকারি দামে নিন, নিজের দামে বিক্রি করুন
      </div>
      <button type="button" className="note" onClick={() => go("inbox")}>
        🔔 <span>{notice || (orders[0] ? `সর্বশেষ অর্ডার ${orders[0].order_no}` : "স্বাগতম! পণ্য বেছে অর্ডার দিন।")}</span>
      </button>
      <div className="soc">
        <button type="button" onClick={() => go("support")}>
          <i style={{ background: "#fb923c" }}>🎧</i>কল সেন্টার
        </button>
        {link(social.facebook, "#1877f2", "f", "ফেইসবুক")}
        {link(social.youtube, "#e11d1d", "▶", "ইউটিউব")}
        {link(social.telegram, "#229ed9", "✈", "টেলিগ্রাম")}
      </div>
      <div className="card">
        <h2 style={{ color: "var(--or2)", margin: 0 }}>ভেন্ডর জোন</h2>
        <p className="mut">ড্রপশিপিংয়ের সব পণ্য এক জায়গায়</p>
        <button type="button" className="btn s" onClick={() => go("products")}>ভিজিট করুন →</button>
      </div>
      <div className="tiles y">
        <Tile icon="👕" c="c1" label="সকল প্রোডাক্টস" onClick={() => go("products")} />
        <Tile icon="♥" c="c2" label="ফেভারিট" onClick={() => go("favs")} />
        <Tile icon="📈" c="c3" label="টপ সেলিং" onClick={() => go("top")} />
        <Tile icon="🔎" c="c4" label="সার্চ প্রোডাক্টস" onClick={() => go("products", "focus")} />
      </div>
      <div className="tiles">
        <Tile icon="📋" c="c2" label="অর্ডার লিস্ট" onClick={() => go("orders")} />
        <Tile icon="📦" c="c3" label="অ্যাক্টিভ অর্ডারস" onClick={() => go("orders", "Pending")} />
        <Tile icon="📊" c="c4" label="সেলস ড্যাশবোর্ড" onClick={() => go("dash")} />
        <Tile icon="🧾" c="c1" label="ব্যালান্স স্টেটমেন্ট" onClick={() => go("balance")} />
        <Tile icon="🧺" c="c2" label="অর্ডার তালিকা" onClick={() => go("cart")} />
        <Tile icon="🏷️" c="c1" label="আমার প্রোডাক্ট" onClick={() => go("mine")} />
        <Tile icon="👥" c="c3" label="আমার রিসেলার" onClick={() => go("resellers")} />
        <Tile icon="🎧" c="c4" label="সাপোর্ট" onClick={() => go("support")} />
      </div>
    </>
  );
}

interface ListProps {
  mode: "products" | "top" | "favs";
  products: Prod[];
  orders: DsOrder[];
  favs: string[];
  autoFocus: boolean;
  onOpen: (id: string) => void;
  onShare: (p: Prod) => void;
  onFav: (id: string) => void;
}

export function DsList({ mode, products, orders, favs, autoFocus, onOpen, onShare, onFav }: ListProps) {
  const [q, setQ] = useState("");
  let list = products.filter((p) => productTitle(p).toLowerCase().includes(q.trim().toLowerCase()));
  if (mode === "favs") list = list.filter((p) => favs.includes(p.product_id));
  if (mode === "top") {
    // নিজের অর্ডারে সবচেয়ে বেশি বিক্রি হওয়া পণ্য
    const sold: Record<string, number> = {};
    orders
      .filter((o) => o.status !== "Cancelled" && o.status !== "Returned")
      .forEach((o) => (o.ds_order_items ?? []).forEach((it) => (sold[it.product_id] = (sold[it.product_id] ?? 0) + it.qty)));
    list = list.filter((p) => sold[p.product_id]).sort((a, b) => sold[b.product_id] - sold[a.product_id]);
  }
  const grid = (items: Prod[]) => (
    <div className="pg">
      {items.map((p) => (
        <ProductTile key={p.product_id} p={p} fav={favs.includes(p.product_id)} onOpen={() => onOpen(p.product_id)} onShare={() => onShare(p)} onFav={() => onFav(p.product_id)} />
      ))}
    </div>
  );
  const cats = Array.from(new Set(list.map(category)));
  return (
    <>
      <input aria-label="সার্চ" placeholder="🔎 প্রোডাক্ট খুঁজুন" value={q} autoFocus={autoFocus} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      {mode === "top" && <div className="sec">আপনার টপ সেলিং প্রোডাক্টস</div>}
      {mode === "favs" && <div className="sec">ফেভারিট প্রোডাক্টস</div>}
      {!list.length && <div className="card mut" style={{ textAlign: "center" }}>কোনো প্রোডাক্ট পাওয়া যায়নি।</div>}
      {mode === "top"
        ? grid(list)
        : cats.map((c) => (
            <React.Fragment key={c}>
              <div className="sec">
                {c} ({list.filter((p) => category(p) === c).length})
              </div>
              {grid(list.filter((p) => category(p) === c))}
            </React.Fragment>
          ))}
    </>
  );
}

interface ProductProps {
  p: Prod;
  mySell?: number;
  fav: boolean;
  busy: boolean;
  onFav: () => void;
  onShare: () => void;
  onSave: (sell: number) => void;
  onAdd: (sell: number, qty: number, variant: string, checkout: boolean) => void;
}

export function DsProductView({ p, mySell, fav, busy, onFav, onShare, onSave, onAdd }: ProductProps) {
  const [size, setSize] = useState("");
  const [other, setOther] = useState("");
  const [qty, setQty] = useState("1");
  const [sell, setSell] = useState(mySell != null ? String(mySell) : "");
  const wholesale = Number(p.wholesale);
  const suggested = Number(p.products?.current_price ?? 0);
  const stock = stockOf(p);
  const sizes = Array.from(new Set((p.products?.product_variants ?? []).map((v) => [v.size, v.color].filter(Boolean).join(" / ")).filter(Boolean)));
  const sellNum = Number(sell);
  const qtyNum = Math.floor(Number(qty) || 0);
  const priceOk = sellNum >= wholesale;
  const canAdd = !busy && priceOk && qtyNum >= 1 && qtyNum <= 50 && stock !== 0 && (!sizes.length || !!size);
  const variant = [size, other.trim()].filter(Boolean).join(" / ");

  return (
    <div className="card">
      <Img p={p} />
      <h2 style={{ margin: "10px 0 6px" }}>{productTitle(p)}</h2>
      <div className="two" style={{ textAlign: "center" }}>
        <div className="card" style={{ margin: 0 }}>প্রাইস: <span className="pink">{tk(wholesale)}</span></div>
        <div className="card" style={{ margin: 0 }}>
          স্টক: <b style={{ color: stock === 0 ? "var(--bad)" : "var(--ok)" }}>{stock === 0 ? "নেই" : stock == null ? "আছে" : `আছে (${stock})`}</b>
        </div>
      </div>
      {suggested > 0 && <p>সাজেস্টেড বিক্রয় মূল্য <span className="pink">{tk(suggested)}</span></p>}
      {sizes.length > 0 && (
        <div className="sizes">
          <b>সাইজ:</b>
          {sizes.map((s) => (
            <label key={s}>
              <input type="radio" name="ds-size" checked={size === s} onChange={() => setSize(s)} /> {s}
            </label>
          ))}
        </div>
      )}
      <label className="l" htmlFor="ds-other">{sizes.length ? "অতিরিক্ত নোট (ঐচ্ছিক)" : "সাইজ / কালার (ঐচ্ছিক)"}</label>
      <input id="ds-other" value={other} onChange={(e) => setOther(e.target.value)} />
      <label className="l" htmlFor="ds-qty">পরিমাণ/পিস</label>
      <input id="ds-qty" type="number" min={1} max={50} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
      <label className="l" htmlFor="ds-sell">বিক্রয়-মূল্য (প্রতি পিস)</label>
      <input id="ds-sell" type="number" inputMode="decimal" placeholder={`কমপক্ষে ${wholesale}`} value={sell} onChange={(e) => setSell(e.target.value)} />
      {sellNum > 0 && (
        <p style={{ color: priceOk ? "var(--ok)" : "var(--bad)", fontWeight: 700 }}>
          {priceOk ? `আপনার লাভ ${tk((sellNum - wholesale) * Math.max(qtyNum, 0))}` : "বিক্রয়মূল্য প্রাইসের চেয়ে কম হতে পারবে না"}
        </p>
      )}
      <div className="two" style={{ marginTop: 12 }}>
        <button type="button" className="btn o" onClick={onFav}>{fav ? "♥ ফেভারিট" : "♡ ফেভারিট"}</button>
        <button type="button" className="btn o" onClick={onShare}>🔗 লিংক কপি</button>
      </div>
      <button type="button" className="btn g" style={{ marginTop: 10 }} disabled={!canAdd} onClick={() => onAdd(sellNum, qtyNum, variant, true)}>
        🧺 অর্ডার তৈরি করুন
      </button>
      <button type="button" className="btn o" style={{ marginTop: 8 }} disabled={!canAdd} onClick={() => onAdd(sellNum, qtyNum, variant, false)}>
        অর্ডার তালিকায় রেখে আরও পণ্য দেখুন
      </button>
      <button type="button" className="btn o" style={{ marginTop: 8 }} disabled={busy || !priceOk} onClick={() => onSave(sellNum)}>
        {mySell != null ? "✓ আমার দাম বদলান" : "+ আমার প্রোডাক্টে যোগ করুন"}
      </button>
    </div>
  );
}
