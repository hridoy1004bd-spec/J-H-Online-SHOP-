import React from "react";
import "../../styles/dropship.css";
import { DsProduct, productImage, productTitle, tk } from "../../services/dropshipService";

/** পণ্য + ক্যাটাগরি, সাইজ ও স্টক */
export type Prod = DsProduct & {
  products?: DsProduct["products"] & {
    categories?: { name_bn: string | null; name_en: string | null } | null;
    product_variants?: { size: string | null; color: string | null; stock_qty: number | null }[] | null;
    inventory?: { quantity: number | null; reserved: number | null }[] | null;
  };
};

export const FULL_SELECT =
  "product_id,wholesale,is_active,products(name_bn,name_en,current_price,old_price,product_images(url,is_main,sort_order),categories(name_bn,name_en),product_variants(size,color,stock_qty),inventory(quantity,reserved))";

export const category = (p: Prod) => p.products?.categories?.name_bn || p.products?.categories?.name_en || "অন্যান্য";

/** স্টক জানা না থাকলে null */
export function stockOf(p: Prod): number | null {
  const inv = p.products?.inventory ?? [];
  if (inv.length) return Math.max(0, inv.reduce((s, x) => s + Number(x.quantity ?? 0) - Number(x.reserved ?? 0), 0));
  const v = p.products?.product_variants ?? [];
  if (v.length) return v.reduce((s, x) => s + Number(x.stock_qty ?? 0), 0);
  return null;
}

export function Tile({ icon, c, label, onClick }: { icon: string; c: string; label: string; onClick: () => void }) {
  return (
    <button type="button" className="tile" onClick={onClick}>
      <i className={c}>{icon}</i>
      {label}
    </button>
  );
}

export function Img({ p }: { p: Prod }) {
  const src = productImage(p);
  return src ? <img className="ph" src={src} alt={productTitle(p)} loading="lazy" /> : <span className="ph none">📦</span>;
}

export function ProductTile({ p, fav, onOpen, onShare, onFav }: { p: Prod; fav: boolean; onOpen: () => void; onShare: () => void; onFav: () => void }) {
  return (
    <div className="pc">
      <button type="button" className="open" onClick={onOpen}>
        <Img p={p} />
        <b>{productTitle(p)}</b>
        <span className="pr">
          <span>প্রাইস</span>
          <span className="pink">{tk(p.wholesale)}</span>
        </span>
        {stockOf(p) === 0 && <span className="pr" style={{ color: "var(--bad)" }}>স্টক শেষ</span>}
      </button>
      <div className="acts">
        <button type="button" aria-label="লিংক কপি" onClick={onShare}>🔗</button>
        <button type="button" aria-label="ফেভারিট" onClick={onFav}>{fav ? "♥" : "♡"}</button>
      </div>
    </div>
  );
}

export function Badge({ s, label }: { s: string; label: string }) {
  const cls = ["Delivered", "Paid", "Approved"].includes(s) ? " ok" : ["Cancelled", "Returned", "Rejected", "Suspended"].includes(s) ? " no" : "";
  return <span className={"bd" + cls}>{label}</span>;
}

export interface NavItem {
  k: string;
  icon: string;
  label: string;
}

export function Shell(props: {
  nav: NavItem[];
  active: string;
  onNav: (k: string) => void;
  right?: React.ReactNode;
  menu: React.ReactNode;
  menuOpen: boolean;
  onMenu: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="jhds app">
      <header>
        <button type="button" className="ib" aria-label="মেনু" onClick={props.onMenu}>☰</button>
        <div className="logo">JH</div>
        <div className="brand">
          J H Online SHOP<small>Dropshipping Platform</small>
        </div>
        {props.right}
      </header>
      {props.menuOpen && <div className="menu" onClick={props.onMenu}>{props.menu}</div>}
      <main>{props.children}</main>
      <nav className="tabs">
        <div>
          {props.nav.map((n) => (
            <button type="button" key={n.k} className={props.active === n.k ? "on" : ""} onClick={() => props.onNav(n.k)}>
              <span>{n.icon}</span>
              {n.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
