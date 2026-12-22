import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { mobileToInternalEmail, otpService, signupErrorMessage } from "../../services/otpService";
import { isValidBangladeshiMobile } from "../../utils/validation";
import { useToast } from "../../contexts/ToastContext";

const PHONE = import.meta.env.VITE_PHONE_NUMBER;
const WHATSAPP = import.meta.env.VITE_WHATSAPP_NUMBER;

interface Props {
  view: string;
  go: (v: string) => void;
  onAuthed: () => Promise<void>;
}

/** লগইন ছাড়া অবস্থা: হোম, লগইন, রেজিস্ট্রেশন, যোগাযোগ */
export default function DsGuest({ view, go, onAuthed }: Props) {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState("");
  const [otpRequired, setOtpRequired] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    otpService.getOtpRequired().then(setOtpRequired);
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidBangladeshiMobile(mobile)) return showToast("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন", "error");
    if (pw.length < 4) return showToast("পাসওয়ার্ড দিন", "error");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: mobileToInternalEmail(mobile), password: pw });
    setBusy(false);
    if (error) return showToast("মোবাইল নম্বর বা পাসওয়ার্ড ভুল হয়েছে", "error");
    showToast("লগইন সফল", "success");
    await onAuthed();
    go("home");
  }

  async function register(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return showToast("আপনার নাম লিখুন", "error");
    if (!isValidBangladeshiMobile(mobile)) return showToast("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন", "error");
    if (pw.length < 6) return showToast("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন", "error");
    setBusy(true);
    try {
      if (!otpRequired) {
        const r = await otpService.signupWithPassword(mobile, name.trim(), pw);
        if (!r.success) {
          if (r.code === "ACCOUNT_EXISTS") go("login");
          return showToast(signupErrorMessage(r.code, "bn"), "error");
        }
      } else if (!otpSent) {
        const r = await otpService.sendOtp(mobile, "login");
        if (!r.success) return showToast(r.error || "ওটিপি পাঠানো যায়নি", "error");
        setDevOtp(r.devMode ? r.devOtp ?? "" : "");
        setOtpSent(true);
        return;
      } else {
        const r = await otpService.verifyOtp(mobile, otp, name.trim(), pw);
        if (!r.success) return showToast(r.error || "ওটিপি মেলেনি", "error");
      }
      showToast("অ্যাকাউন্ট তৈরি হয়েছে। এবার ড্রপশিপার তথ্য দিন।", "success");
      await onAuthed();
      go("home");
    } finally {
      setBusy(false);
    }
  }

  const pass = (auto: string) => (
    <>
      <label className="l" htmlFor="ds-pw">পাসওয়ার্ড</label>
      <div style={{ display: "flex", gap: 8 }}>
        <input id="ds-pw" type={show ? "text" : "password"} autoComplete={auto} value={pw} onChange={(e) => setPw(e.target.value)} />
        <button type="button" className="btn o s" onClick={() => setShow(!show)}>{show ? "লুকান" : "দেখান"}</button>
      </div>
    </>
  );
  const mob = (
    <>
      <label className="l" htmlFor="ds-mob">মোবাইল নম্বর</label>
      <input id="ds-mob" type="tel" inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" autoComplete="username" value={mobile}
        onChange={(e) => { setMobile(e.target.value.replace(/\D/g, "")); setOtpSent(false); }} />
    </>
  );

  if (view === "login")
    return (
      <form className="card" onSubmit={login}>
        <h2>লগইন</h2>
        {mob}
        {pass("current-password")}
        <button className="btn" style={{ marginTop: 14 }} disabled={busy}>লগইন করুন</button>
        <p className="mut" style={{ textAlign: "center", marginTop: 12 }}>
          পাসওয়ার্ড ভুলে গেলে <Link to="/account"><b>OTP দিয়ে ঢুকুন</b></Link>
        </p>
      </form>
    );

  if (view === "register")
    return (
      <form className="card" onSubmit={register}>
        <h2>ড্রপশিপার রেজিস্ট্রেশন</h2>
        <p className="mut">ধাপ ১: অ্যাকাউন্ট খুলুন। ধাপ ২: ড্রপশিপার তথ্য জমা দিন।</p>
        <label className="l" htmlFor="ds-name">পুরো নাম</label>
        <input id="ds-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        {mob}
        {pass("new-password")}
        {otpSent && (
          <>
            <label className="l" htmlFor="ds-otp">ওটিপি কোড</label>
            <input id="ds-otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value)} />
            {devOtp && <p className="mut">টেস্ট ওটিপি: {devOtp}</p>}
          </>
        )}
        <button className="btn" style={{ marginTop: 14 }} disabled={busy}>
          {otpRequired && !otpSent ? "ওটিপি পাঠান" : "রেজিস্ট্রেশন করুন"}
        </button>
      </form>
    );

  if (view === "contact")
    return (
      <div className="card">
        <h2>যোগাযোগ</h2>
        {PHONE && <p>হটলাইন: <a href={`tel:${PHONE}`}><b>{PHONE}</b></a></p>}
        {WHATSAPP && <a className="btn g" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">WhatsApp করুন</a>}
        {!PHONE && !WHATSAPP && <p className="mut">যোগাযোগ নম্বর এখনো দেওয়া হয়নি।</p>}
      </div>
    );

  return (
    <div className="hero">
      <h1>দেশের সেরা <em>ড্রপশিপিং</em> ও <em>রিসেলিং</em> প্ল্যাটফর্ম</h1>
      <p className="lead">কোনো পুঁজি ছাড়াই ফ্রি রেজিস্ট্রেশন করে ঘরে বসে বিজনেস করুন J H Online SHOP এর মাধ্যমে।</p>
      <div className="two">
        <button type="button" className="btn" onClick={() => go("register")}>রেজিস্ট্রেশন করুন</button>
        <button type="button" className="btn o" onClick={() => go("login")}>লগইন</button>
      </div>
      <div className="flow">
        <div><b>🛍️</b>১. কাস্টমার অর্ডার</div>
        <div><b>📦</b>২. আমরা প্যাকেট করি</div>
        <div><b>💰</b>৩. আপনার লাভ জমা</div>
      </div>
    </div>
  );
}
