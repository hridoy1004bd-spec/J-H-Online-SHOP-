import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useToast } from "../contexts/ToastContext";
import { rpc } from "../services/platformService";
import { accountCreate } from "../pages/admin/AdminAccounts";

interface Row {
  reseller_id: string;
  name: string;
  mobile: string;
  status: string;
  extra_pct: number;
}

export default function DsResellers() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [f, setF] = useState({ name: "", mobile: "", password: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await rpc<Row[]>("ds_my_resellers", {});
      setRows(data ?? []);
    } catch {
      setRows([]);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    setSaving(true);
    try {
      await accountCreate({ role: "reseller", ...f });
      showToast("রিসেলার যোগ হয়েছে — অ্যাডমিন অনুমোদন দিলে চালু হবে ✓");
      setF({ name: "", mobile: "", password: "" });
      load();
    } catch (e) {
      showToast((e as Error).message, "error");
    }
    setSaving(false);
  }
  void supabase;

  return (
    <div>
      <section className="card">
        <h2>নতুন রিসেলার যোগ করুন</h2>
        <label className="l">নাম</label>
        <input aria-label="নাম" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <label className="l">মোবাইল</label>
        <input aria-label="মোবাইল" placeholder="01XXXXXXXXX" inputMode="numeric" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} />
        <label className="l">পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</label>
        <input aria-label="পাসওয়ার্ড" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button type="button" className="btn" style={{ marginTop: 12 }} disabled={saving} onClick={add}>
          {saving ? "..." : "রিসেলার যোগ করুন"}
        </button>
      </section>
      <section className="card">
        <b>আমার রিসেলার ({rows.length})</b>
        {rows.length === 0 && <p className="mut">এখনো কোনো রিসেলার নেই।</p>}
        {rows.map((r) => (
          <div key={r.reseller_id} className="item">
            <b>{r.name}</b> {r.mobile}
            <p>
              {r.status === "Approved" ? "সক্রিয়" : "অনুমোদনের অপেক্ষায়"} · বাড়তি {Number(r.extra_pct)}%
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
