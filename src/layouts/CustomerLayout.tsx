import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import Footer from "../components/Footer";
import FloatingContact from "../components/FloatingContact";
import { supabase } from "../lib/supabase";

type Role = "loading" | "reseller" | "other";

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
        supabase.from("telecom_resellers").select("id,kind").eq("user_id", session.user.id).maybeSingle(),
        supabase.from("ds_partners").select("id").eq("user_id", session.user.id).maybeSingle()
      ]);
      // শুধু খাঁটি রিসেলারকেই শপ থেকে সরানো হয়; ইউজার/ড্রপশিপার/কাস্টমার স্বাভাবিকভাবে শপ ব্যবহার করবে
      if (!dead) setRole(!ds && data && (data as { kind?: string }).kind !== "user" ? "reseller" : "other");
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

  // /telecom ও /dropshipper — শপের হেডার/ফুটার ছাড়া আলাদা অ্যাপ (লগআউট করে বের হবে)
  const isApp = pathname === "/telecom" || pathname === "/dropshipper";
  if (role === "reseller" && pathname !== "/telecom") return <Navigate to="/telecom" replace />;
  if (isApp || role === "reseller") {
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
