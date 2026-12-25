import React, { useState } from "react";
import { BadgeCheck, Link2, ShoppingBasket, X } from "lucide-react";
import { DsProduct, productImage, productTitle, tk } from "../services/dropshipService";

const SIZES = ["S", "M", "L", "XL", "XXL"];
const inp = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-sm outline-none focus:border-orange-500";

interface Props {
  product: DsProduct;
  currentSell?: number;
  busy: boolean;
  /** ড্রপশিপ সেটিংসের ডেলিভারি চার্জ (সার্ভার যেটা অর্ডারে ধরে) */
  deliveryCharge: number;
  onClose: () => void;
  /** শুধু My Products-এ দাম সেভ করে (অর্ডার তালিকায় যোগ না করে) */
  onSave: (sell: number) => void;
  onShare: () => void;
  /** দাম সেভ করে অর্ডার তালিকায় যোগ করে */
  onAdd: (sell: number, qty: number, variant: string) => void;
}

/** প্রোডাক্ট ডিটেইল: ছবি, প্রাইস, সাজেস্টেড দাম, সাইজ, পরিমাণ, বিক্রয়-মূল্য, "অর্ডার তালিকায় অ্যাড করুন" */
export default function DsProductSheet({ product, currentSell, busy, deliveryCharge, onClose, onSave, onShare, onAdd }: Props) {
  const img = productImage(product);
  const wholesale = Number(product.wholesale);
  const suggested = Number(product.products?.current_price ?? 0);
  const [size, setSize] = useState("");
  const [other, setOther] = useState("");
  const [qty, setQty] = useState("1");
  const [sell, setSell] = useState(currentSell != null ? String(currentSell) : "");

  const sellNum = Number(sell);
  const qtyNum = Math.floor(Number(qty) || 0);
  const profit = sellNum > 0 ? (sellNum - wholesale) * Math.max(qtyNum, 0) : null;
  const variant = [size, other.trim()].filter(Boolean).join(" / ");
  const tooLow = sellNum > 0 && sellNum < wholesale;
  const canAdd = !busy && sellNum >= wholesale && qtyNum >= 1 && qtyNum <= 50;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white pb-4 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-teal px-4 py-3 text-white">
          <b className="truncate">{productTitle(product)}</b>
          <button aria-label="বন্ধ করুন" onClick={onClose}><X size={22} /></button>
        </div>
        <div className="p-4">
          <div className="overflow-hidden rounded-2xl bg-slate-100">
            {img ? <img src={img} alt={productTitle(product)} className="max-h-96 w-full object-cover" /> : <div className="flex h-48 items-center justify-center text-slate-300">ছবি নেই</div>}
          </div>
          <div className="mt-3 flex justify-center gap-2">
            <button onClick={onShare} className="inline-flex items-center gap-1 rounded-lg border border-emerald-600 px-3 py-1.5 text-sm font-semibold text-emerald-700"><Link2 size={15} /> লিংক কপি</button>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-2 text-center text-sm font-semibold text-emerald-700"><BadgeCheck size={15} className="mr-1 inline" /> ভেরিফাইড প্রোডাক্ট</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-center text-sm">
            <div className="rounded-xl bg-slate-50 p-2">প্রাইস: <b className="text-pink-600">{tk(wholesale)}</b></div>
            <div className="rounded-xl bg-slate-50 p-2">স্টক: <b className="text-emerald-700">আছে</b></div>
          </div>
          {suggested > 0 && <p className="mt-3 text-sm">প্রোডাক্টটির সাজেস্টেড বিক্রয় মূল্য সর্বোচ্চ <b className="text-pink-600">{tk(suggested)}</b> টাকা।</p>}

          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold">সাইজ:</p>
            <div className="flex flex-wrap gap-3">
              {SIZES.map((s) => (
                <label key={s} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="ds-size" checked={size === s} onChange={() => setSize(s)} className="h-5 w-5 accent-orange-600" /> {s}
                </label>
              ))}
            </div>
            <input className={inp + " mt-2 text-left"} placeholder="অন্য সাইজ বা কালার (ঐচ্ছিক)" value={other} onChange={(e) => setOther(e.target.value)} />
          </div>

          <div className="mt-4 grid grid-cols-[1fr_1.4fr] items-center gap-3">
            <label htmlFor="ds-qty" className="text-sm font-semibold">পরিমাণ/পিস</label>
            <input id="ds-qty" className={inp} type="number" min={1} max={50} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
            <label htmlFor="ds-sell" className="text-sm font-semibold">বিক্রয়-মূল্য ৳</label>
            <input id="ds-sell" className={inp} type="number" inputMode="decimal" placeholder={`কমপক্ষে ${wholesale}`} value={sell} onChange={(e) => setSell(e.target.value)} />
          </div>
          {tooLow && <p className="mt-2 text-xs font-bold text-red-600">বিক্রয়মূল্য প্রাইসের (পাইকারি) চেয়ে কম হতে পারবে না।</p>}
          {sellNum > 0 && !tooLow && qtyNum >= 1 && (
            <div className="mt-3 space-y-1 rounded-xl border-2 border-dashed border-orange-500 bg-orange-50 p-3 text-sm">
              <div className="flex justify-between"><span>পণ্যের দাম (আপনার প্রাইস)</span><b>{tk(wholesale * qtyNum)}</b></div>
              <div className="flex justify-between"><span>কাস্টমারের কাছ থেকে নেবেন (পণ্য)</span><b>{tk(sellNum * qtyNum)}</b></div>
              <div className="flex justify-between"><span>ডেলিভারি চার্জ (চেকআউটে যোগ হবে)</span><b>{tk(deliveryCharge)}</b></div>
              <div className="flex justify-between border-t border-orange-200 pt-1 text-base font-extrabold"><span>কাস্টমার মোট দেবে</span><b>{tk(sellNum * qtyNum + deliveryCharge)}</b></div>
              <div className="flex justify-between text-base font-extrabold text-emerald-700"><span>আপনার লাভ</span><b>{tk(profit ?? 0)}</b></div>
              <p className="text-xs text-slate-500">লাভ = কাস্টমারের কাছ থেকে নেওয়া পণ্যের দাম − আপনার প্রাইস। ডেলিভারি চার্জ লাভে ধরা হয় না।</p>
            </div>
          )}

          <button disabled={!canAdd} onClick={() => onAdd(sellNum, qtyNum, variant)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-orange py-3.5 font-extrabold text-white shadow-md disabled:opacity-50">
            <ShoppingBasket size={20} /> অর্ডার তালিকায় অ্যাড করুন
          </button>
          <button disabled={busy || !(sellNum >= wholesale)} onClick={() => onSave(sellNum)} className="mt-2 w-full rounded-2xl border-2 border-teal py-3 text-sm font-bold text-teal disabled:opacity-50">
            শুধু মাই প্রোডাক্টসে রাখুন (লিংক শেয়ারের জন্য)
          </button>
        </div>
      </div>
    </div>
  );
}
