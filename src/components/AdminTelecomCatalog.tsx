import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useToast } from "../contexts/ToastContext";
import { BANNER_GO, TILE_PRESETS, TelBanner, TelTile, productMatches } from "../services/telecomCatalogService";
import { TILE_ICONS, tileIcon } from "./reseller/tileIcons";
import { TelProduct, telErr } from "../services/telecomService";

const card = "bg-white border border-border rounded-2xl p-4 mb-3";
const btn = "press bg-teal text-white font-bold text-xs px-3 py-2 rounded-lg disabled:opacity-60";
const btnGhost = "press bg-teal-tint text-teal-dark font-bold text-xs px-3 py-2 rounded-lg disabled:opacity-60";
const btnRed = "press bg-red-600 text-white font-bold text-xs px-3 py-2 rounded-lg disabled:opacity-60";

type TileForm = { label: string; icon: string; color: string; kind: "shop" | "link"; category: string; url: string; need_cards: boolean; sort_order: string };
const EMPTY_TILE: TileForm = { label: "", icon: "ticket", color: "#e5126f", kind: "shop", category: "", url: "", need_cards: true, sort_order: "100" };
type BnForm = { title: string; subtitle: string; button_text: string; bg1: string; bg2: string; go_view: string; sort_order: string };
const EMPTY_BN: BnForm = { title: "", subtitle: "", button_text: "", bg1: "#e5126f", bg2: "#ff7ab0", go_view: "none", sort_order: "100" };

/** অ্যাডমিন: রিসেলার হোমের সার্ভিস টাইল (কলিং কার্ড / রিচার্জ কার্ড / VPN / মোবাইল কার্ড …) ও ব্যানার */
export default function AdminTelecomCatalog({ products, onGoProducts }: { products: TelProduct[]; onGoProducts: () => void }) {
  const { showToast } = useToast();
  const [sub, setSub] = useState<"tiles" | "banners">("tiles");
  const [tiles, setTiles] = useState<TelTile[]>([]);
  const [banners, setBanners] = useState<TelBanner[]>([]);
  const [busy, setBusy] = useState(false);
  const [tf, setTf] = useState<TileForm>(EMPTY_TILE);
  const [tEdit, setTEdit] = useState<number | null>(null);
  const [bf, setBf] = useState<BnForm>(EMPTY_BN);
  const [bEdit, setBEdit] = useState<number | null>(null);

  const load = useCallback(async () => {
    const [t, b] = await Promise.all([
      supabase.from("telecom_tiles").select("*").order("sort_order").order("id"),
      supabase.from("telecom_banners").select("*").order("sort_order").order("id")
    ]);
    setTiles((t.data ?? []) as TelTile[]);
    setBanners((b.data ?? []) as TelBanner[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) {
    setBusy(true);
    try {
      const { error } = await fn();
      if (error) throw error;
      showToast(ok, "success");
      await load();
      return true;
    } catch (e) {
      showToast(telErr(e), "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const tilePayload = (f: TileForm) => ({
    label: f.label.trim(),
    icon: f.icon,
    color: f.color,
    kind: f.kind,
    category: f.kind === "shop" ? f.category.trim() : "",
    url: f.kind === "link" ? f.url.trim() : "",
    need_cards: f.need_cards,
    sort_order: Math.round(Number(f.sort_order)) || 100
  });
  const bnPayload = (f: BnForm) => ({
    title: f.title.trim(),
    subtitle: f.subtitle.trim(),
    button_text: f.button_text.trim(),
    bg1: f.bg1,
    bg2: f.bg2,
    go_view: f.go_view,
    sort_order: Math.round(Number(f.sort_order)) || 100
  });

  function tileFormUi() {
    const Prev = tileIcon(tf.icon);
    return (
      <div className={card}>
        <div className="font-extrabold text-sm mb-3">{tEdit ? "টাইল এডিট" : "নতুন সার্ভিস টাইল"}</div>
        {!tEdit && (
          <div className="mb-3">
            <div className="text-[11px] font-bold text-mute mb-1">এক ট্যাপে যোগ করুন (পরে বদলানো যাবে)</div>
            <div className="flex flex-wrap gap-1.5">
              {TILE_PRESETS.map((p) => (
                <button key={p.label} className={btnGhost} onClick={() => setTf({ ...EMPTY_TILE, label: p.label, icon: p.icon, color: p.color, category: p.category })}>
                  + {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-3 mb-3">
          <span className="w-14 h-14 rounded-full grid place-items-center shrink-0" style={{ background: tf.color + "22", color: tf.color }}>
            <Prev size={26} />
          </span>
          <input className="input flex-1" placeholder="টাইলের নাম (যেমন Calling card)" value={tf.label} onChange={(e) => setTf({ ...tf, label: e.target.value })} />
        </div>
        <div className="text-[11px] font-bold text-mute mb-1">আইকন</div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {Object.keys(TILE_ICONS).map((k) => {
            const I = TILE_ICONS[k];
            return (
              <button key={k} type="button" onClick={() => setTf({ ...tf, icon: k })} className={`press w-10 h-10 rounded-lg grid place-items-center border ${tf.icon === k ? "border-teal bg-teal-tint text-teal-dark" : "border-border"}`} aria-label={k}>
                <I size={18} />
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <label className="text-[11px] font-bold text-mute">
            রং
            <input type="color" className="block w-full h-10 mt-1 rounded" value={tf.color} onChange={(e) => setTf({ ...tf, color: e.target.value })} />
          </label>
          <label className="text-[11px] font-bold text-mute">
            ক্রম (ছোট আগে)
            <input className="input mt-1" type="number" value={tf.sort_order} onChange={(e) => setTf({ ...tf, sort_order: e.target.value })} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          {(["shop", "link"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setTf({ ...tf, kind: k })} className={`press rounded-lg py-2 text-xs font-bold ${tf.kind === k ? "bg-teal text-white" : "bg-teal-tint text-teal-dark"}`}>
              {k === "shop" ? "কার্ড/পণ্যের দোকান" : "বাইরের লিংক"}
            </button>
          ))}
        </div>
        {tf.kind === "shop" ? (
          <>
            <input className="input mb-1" placeholder="ক্যাটাগরির শব্দ (যেমন call, vpn, recharge card)" value={tf.category} onChange={(e) => setTf({ ...tf, category: e.target.value })} />
            <div className="text-[11px] text-mute mb-2">যে পণ্যের ক্যাটাগরি বা নামে এই শব্দটা আছে, সেগুলোই এই টাইলে দেখাবে। পণ্য যোগ করার সময় ক্যাটাগরি ঘরে একই শব্দ লিখুন।</div>
            <label className="flex items-center gap-2 text-xs font-semibold mb-3">
              <input type="checkbox" checked={tf.need_cards} onChange={(e) => setTf({ ...tf, need_cards: e.target.checked })} /> শুধু "Cards" অনুমতি পাওয়া রিসেলাররা দেখবে
            </label>
          </>
        ) : (
          <input className="input mb-3" placeholder="https://… বা wa.me নম্বর" value={tf.url} onChange={(e) => setTf({ ...tf, url: e.target.value })} />
        )}
        <div className="flex gap-2">
          <button
            className={btn + " flex-1"}
            disabled={busy}
            onClick={async () => {
              if (!tf.label.trim()) return showToast("টাইলের নাম লিখুন", "error");
              if (tf.kind === "shop" && !tf.category.trim()) return showToast("ক্যাটাগরির শব্দ লিখুন", "error");
              if (tf.kind === "link" && !tf.url.trim()) return showToast("লিংক লিখুন", "error");
              const ok = await run(() => (tEdit ? supabase.from("telecom_tiles").update(tilePayload(tf)).eq("id", tEdit) : supabase.from("telecom_tiles").insert(tilePayload(tf))), tEdit ? "টাইল আপডেট হয়েছে" : "টাইল যোগ হয়েছে");
              if (ok) {
                setTf(EMPTY_TILE);
                setTEdit(null);
              }
            }}
          >
            {tEdit ? "সংরক্ষণ" : "টাইল যোগ করুন"}
          </button>
          {tEdit && (
            <button className={btnGhost} onClick={() => { setTEdit(null); setTf(EMPTY_TILE); }}>
              বাতিল
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-1.5 mb-3">
        {([["tiles", "সার্ভিস টাইল"], ["banners", "হোম ব্যানার"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setSub(k)} className={`press px-3 py-2 rounded-lg text-xs font-bold ${sub === k ? "bg-teal text-white" : "bg-teal-tint text-teal-dark"}`}>
            {l}
          </button>
        ))}
      </div>

      {sub === "tiles" && (
        <>
          <div className={card}>
            <div className="font-extrabold text-sm mb-1">রিসেলার হোমের সার্ভিস টাইল</div>
            <div className="text-[11px] text-mute">নিচে যোগ করা প্রতিটা টাইল রিসেলার অ্যাপের হোমে "Recharge, Drive &amp; more" গ্রিডে দেখাবে। কলিং কার্ড, রিচার্জ কার্ড, VPN, মোবাইল কার্ড বা নিজের যেকোনো নতুন কার্ড যোগ করুন। তারপর "পণ্য" ট্যাবে ওই ক্যাটাগরিতে কার্ড ও স্টক তুলুন।</div>
            <button className={btnGhost + " mt-3"} onClick={onGoProducts}>
              পণ্য ট্যাবে যান
            </button>
          </div>
          {tileFormUi()}
          {tiles.length === 0 && <div className="text-xs text-mute text-center py-4">কোনো টাইল নেই</div>}
          {tiles.map((t) => {
            const I = tileIcon(t.icon);
            const n = t.kind === "shop" ? products.filter((p) => p.is_active && productMatches(p, t.category)).length : 0;
            return (
              <div key={t.id} className={card + " flex items-center gap-3"}>
                <span className="w-11 h-11 rounded-full grid place-items-center shrink-0" style={{ background: t.color + "22", color: t.color }}>
                  <I size={22} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold text-sm truncate">
                    {t.label} {!t.is_active && <span className="text-[10px] text-red-600 font-bold">(বন্ধ)</span>}
                  </div>
                  <div className="text-[11px] text-mute truncate">
                    {t.kind === "shop" ? `ক্যাটাগরি: ${t.category} · ${n}টি পণ্য চালু` : `লিংক: ${t.url}`} · ক্রম {t.sort_order}
                  </div>
                  {t.kind === "shop" && n === 0 && <div className="text-[11px] text-orange font-bold">এখনো কোনো পণ্য নেই, "পণ্য" ট্যাবে যোগ করুন</div>}
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button className={btnGhost} onClick={() => run(() => supabase.from("telecom_tiles").update({ is_active: !t.is_active }).eq("id", t.id), t.is_active ? "বন্ধ করা হলো" : "চালু করা হলো")}>
                    {t.is_active ? "বন্ধ" : "চালু"}
                  </button>
                  <button
                    className={btnGhost}
                    onClick={() => {
                      setTEdit(t.id);
                      setTf({ label: t.label, icon: t.icon, color: t.color, kind: t.kind, category: t.category, url: t.url, need_cards: t.need_cards, sort_order: String(t.sort_order) });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    এডিট
                  </button>
                  <button className={btnRed} aria-label="মুছুন" onClick={() => window.confirm(`"${t.label}" টাইল মুছবেন? (পণ্য মুছবে না)`) && run(() => supabase.from("telecom_tiles").delete().eq("id", t.id), "মুছে ফেলা হয়েছে")}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </>
      )}

      {sub === "banners" && (
        <>
          <div className={card}>
            <div className="font-extrabold text-sm mb-3">{bEdit ? "ব্যানার এডিট" : "নতুন ব্যানার"}</div>
            <div className="rounded-xl p-4 mb-3 text-white" style={{ background: `linear-gradient(135deg,${bf.bg1},${bf.bg2})` }}>
              <div className="font-extrabold text-lg">{bf.title || "ব্যানারের টাইটেল"}</div>
              <div className="text-xs opacity-90">{bf.subtitle || "সাবটাইটেল"}</div>
              {bf.button_text && <span className="inline-block mt-2 bg-white text-ink text-xs font-bold px-3 py-1 rounded-full">{bf.button_text}</span>}
            </div>
            <input className="input mb-2" placeholder="টাইটেল" value={bf.title} onChange={(e) => setBf({ ...bf, title: e.target.value })} />
            <input className="input mb-2" placeholder="সাবটাইটেল" value={bf.subtitle} onChange={(e) => setBf({ ...bf, subtitle: e.target.value })} />
            <input className="input mb-2" placeholder="বাটনের লেখা (ঐচ্ছিক)" value={bf.button_text} onChange={(e) => setBf({ ...bf, button_text: e.target.value })} />
            <div className="grid grid-cols-3 gap-2 mb-2">
              <label className="text-[11px] font-bold text-mute">
                রং ১<input type="color" className="block w-full h-10 mt-1 rounded" value={bf.bg1} onChange={(e) => setBf({ ...bf, bg1: e.target.value })} />
              </label>
              <label className="text-[11px] font-bold text-mute">
                রং ২<input type="color" className="block w-full h-10 mt-1 rounded" value={bf.bg2} onChange={(e) => setBf({ ...bf, bg2: e.target.value })} />
              </label>
              <label className="text-[11px] font-bold text-mute">
                ক্রম
                <input className="input mt-1" type="number" value={bf.sort_order} onChange={(e) => setBf({ ...bf, sort_order: e.target.value })} />
              </label>
            </div>
            <label className="text-[11px] font-bold text-mute block mb-3">
              ক্লিক করলে কোথায় যাবে
              <select className="input mt-1" value={bf.go_view} onChange={(e) => setBf({ ...bf, go_view: e.target.value })}>
                {BANNER_GO.map((g) => (
                  <option key={g.k} value={g.k}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <button
                className={btn + " flex-1"}
                disabled={busy}
                onClick={async () => {
                  if (!bf.title.trim()) return showToast("টাইটেল লিখুন", "error");
                  const ok = await run(() => (bEdit ? supabase.from("telecom_banners").update(bnPayload(bf)).eq("id", bEdit) : supabase.from("telecom_banners").insert(bnPayload(bf))), bEdit ? "ব্যানার আপডেট হয়েছে" : "ব্যানার যোগ হয়েছে");
                  if (ok) {
                    setBf(EMPTY_BN);
                    setBEdit(null);
                  }
                }}
              >
                <Plus size={13} className="inline -mt-0.5" /> {bEdit ? "সংরক্ষণ" : "ব্যানার যোগ করুন"}
              </button>
              {bEdit && (
                <button className={btnGhost} onClick={() => { setBEdit(null); setBf(EMPTY_BN); }}>
                  বাতিল
                </button>
              )}
            </div>
          </div>
          {banners.length === 0 && <div className="text-xs text-mute text-center py-4">কোনো ব্যানার নেই</div>}
          {banners.map((b) => (
            <div key={b.id} className={card}>
              <div className="rounded-xl p-3 mb-3 text-white" style={{ background: `linear-gradient(135deg,${b.bg1},${b.bg2})`, opacity: b.is_active ? 1 : 0.45 }}>
                <div className="font-extrabold">{b.title}</div>
                <div className="text-xs opacity-90">{b.subtitle}</div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button className={btnGhost} onClick={() => run(() => supabase.from("telecom_banners").update({ is_active: !b.is_active }).eq("id", b.id), b.is_active ? "বন্ধ করা হলো" : "চালু করা হলো")}>
                  {b.is_active ? "বন্ধ করুন" : "চালু করুন"}
                </button>
                <button
                  className={btnGhost}
                  onClick={() => {
                    setBEdit(b.id);
                    setBf({ title: b.title, subtitle: b.subtitle, button_text: b.button_text, bg1: b.bg1, bg2: b.bg2, go_view: b.go_view, sort_order: String(b.sort_order) });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  এডিট
                </button>
                <button className={btnRed} aria-label="মুছুন" onClick={() => window.confirm("ব্যানার মুছবেন?") && run(() => supabase.from("telecom_banners").delete().eq("id", b.id), "মুছে ফেলা হয়েছে")}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
