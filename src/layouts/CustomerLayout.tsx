import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import Footer from "../components/Footer";
import FloatingContact from "../components/FloatingContact";
import { supabase } from "../lib/supabase";

type Role = "loading" | "reseller" | "ds" | "other";

export default function CustomerLayout() {
  const [role, setRole] = useState<Role>("loading");
  const { pathname } = useLocation();

  useEffect(() => {
    let dead = false;
    async function check() {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      if (!session) {
        if (!dead) setRole("other");
        return;
      }
      const [{ data }, { data: ds }] = await Promise.all([
        supabase.from("telecom_resellers").select("id").eq("user_id", session.user.id).maybeSingle(),
        supabase.from("ds_partners").select("id").eq("user_id", session.user.id).maybeSingle()
      ]);
      if (!dead) setRole(ds ? "ds" : data ? "reseller" : "other");
    }
    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      setTimeout(check, 0);
    });
    return () => {
      dead = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (role === "loading") return <div className="min-h-screen bg-[#f4f6fb]" />;

  // টেলিকম ইউজার/রিসেলার বা ড্রপশিপার লগইন করলে শপের কিছুই দেখবে না — শুধু নিজের অ্যাপ (লগআউট করে শপে ফিরতে হবে)
  if (role === "reseller" || role === "ds") {
    const allowed = role === "ds" ? ["/dropshipper", "/telecom"] : ["/telecom"];
    if (!allowed.includes(pathname)) return <Navigate to={allowed[0]} replace />;
    return (
      <div className="min-h-screen bg-[#f4f6fb]">
        <Outlet />
      </div>
    );
  }

  // লগইন ছাড়া /telecom বা /dropshipper খুললে শপের হেডার/ফুটার ছাড়াই লগইন পেজ দেখাবে
  if (pathname === "/telecom" || pathname === "/dropshipper") {
    return (
      <div className="min-h-screen bg-[#f4f6fb]">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFCFC]">
      <Header />
      <main className="flex-1 pb-20">
        <Outlet />
        <Footer />
      </main>
      <BottomNav />
      <FloatingContact />
    </div>
  );
}
