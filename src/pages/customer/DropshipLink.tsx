import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { dsErr, dsRpc, tk } from "../../services/dropshipService";
import "../../styles/dropship.css";

interface PubProduct {
  shop_name: string;
  product_id: string;
  name: string;
  description: string;
  image: string | null;
  price: number;
  delivery: number;
}

export default function DropshipLink() {
  const { code = "", pid = "" } = useParams();
  const [p, setP] = useState<PubProduct | null | undefined>(undefined);
  const [qty, setQty] = useState(1);
  const [variant, setVariant] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [addr, setAddr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const [more, setMore] = useState(false);

  useEffect(() => {
    let alive = true;
    dsRpc<PubProduct | null>("ds_public_product", { p_code: code, p_product: pid })
      .then((d) => alive && setP(d))
      .catch(() => alive && setP(null));
    return () => {
      alive = false;
    };
  }, [code, pid]);

  async function submit() {
    setErr("");
    setBusy(true);
    try {
      const no = await dsRpc<string>("ds_public_order", {
        p_code: code,
        p_product: pid,
        p_qty: qty,
        p_name: name,
        p_mobile: mobile,
        p_address: addr,
        p_note: note,
        p_variant: variant
      });
      setDone(no);
    } catch (e) {
      setErr(dsErr(e));
    } finally {
      setBusy(false);
    }
  }

  const page = (c: React.ReactNode, title?: string) => (
    <div className="jhds app" style={{ paddingBottom: 20 }}>
      <header>
        <div className="logo">JH</div>
        <div className="brand">{title || "J H Online SHOP"}</div>
      </header>
      <main>{c}</main>
    </div>
  );

  if (p === undefined) return page(<div className="card">লোড হচ্ছে…</div>);
  if (p === null) return page(<div className="card">এই লিংকটি আর চালু নেই। যিনি পাঠিয়েছেন তাঁর সাথে যোগাযোগ করুন।</div>);

  if (done) {
    return page(
      <div className="card" style={{ textAlign: "center" }}>
        <CheckCircle2 style={{ margin: "0 auto", color: "var(--ok)" }} size={56} />
        <h2>অর্ডার সম্পন্ন হয়েছে</h2>
        <p>আপনার অর্ডার নম্বর</p>
        <h1><em>{done}</em></h1>
        <p className="mut">আমরা শীঘ্রই যোগাযোগ করে অর্ডার নিশ্চিত করব। পণ্য হাতে পেয়ে টাকা দেবেন।</p>
      </div>,
      p.shop_name
    );
  }

  const total = p.price * qty + Number(p.delivery);
  const desc = p.description || "";
  return page(
    <>
      <div className="card">
        {p.image && <img className="ph" src={p.image} alt={p.name} />}
        <h2 style={{ marginTop: 10 }}>{p.name}</h2>
        <p className="pink" style={{ fontSize: 22 }}>{tk(p.price)}</p>
        {desc && (
          <>
            <p style={{ whiteSpace: "pre-line" }} className={more ? "" : "line-clamp-2"}>{desc}</p>
            <button type="button" className="btn o s" onClick={() => setMore(!more)}>{more ? "কম দেখুন" : "আরও দেখুন"}</button>
          </>
        )}
      </div>
      <form className="card" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <h2>অর্ডার করুন (ক্যাশ অন ডেলিভারি)</h2>
        <label className="l">পরিমাণ</label>
        <div className="row" style={{ alignItems: "center" }}>
          <button type="button" className="btn o s" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="কমান">−</button>
          <b>{qty}</b>
          <button type="button" className="btn o s" onClick={() => setQty(Math.min(50, qty + 1))} aria-label="বাড়ান">+</button>
        </div>
        <label className="l">সাইজ / কালার</label>
        <input value={variant} onChange={(e) => setVariant(e.target.value)} />
        <label className="l">আপনার নাম</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <label className="l">মোবাইল নম্বর</label>
        <input inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))} />
        <label className="l">পুরো ঠিকানা</label>
        <textarea rows={3} placeholder="গ্রাম/এলাকা, থানা, জেলা" value={addr} onChange={(e) => setAddr(e.target.value)} />
        <label className="l">নোট (ঐচ্ছিক)</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="item" style={{ marginTop: 10 }}>
          <p>পণ্যের দাম: <b>{tk(p.price * qty)}</b></p>
          <p>ডেলিভারি চার্জ: <b>{tk(p.delivery)}</b></p>
          <p>মোট (হাতে পেয়ে দেবেন): <b>{tk(total)}</b></p>
        </div>
        {err && <div className="warn">{err}</div>}
        <button className="btn g" disabled={busy}>{busy ? "অপেক্ষা করুন…" : "অর্ডার নিশ্চিত করুন"}</button>
      </form>
    </>,
    p.shop_name
  );
}
