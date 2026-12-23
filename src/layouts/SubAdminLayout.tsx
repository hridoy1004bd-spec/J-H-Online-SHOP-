import React from "react";
import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export interface SubLink {
  to: string;
  label: string;
  end?: boolean;
}

// আলাদা অ্যাডমিন প্যানেল — মেইন J H Online Shop অ্যাডমিনের ভেতর থেকে খোলে, নিজস্ব ডিজাইনে
export default function SubAdminLayout({ variant, title, links }: { variant: "telecom" | "dropship"; title: string; links: SubLink[] }) {
  const { isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  if (loading) return <div className="p-8 text-center text-sm text-slate-500">লোড হচ্ছে…</div>;
  if (!isAdmin) return <Navigate to="/admin/login" replace />;

  const tel = variant === "telecom";
  const bar = tel ? "#2196f3" : "#0f172a";
  const page = tel ? "#eeeeee" : "#ecfdf5";
  const accent = tel ? "#2196f3" : "#10b981";

  return (
    <div className="min-h-screen" style={{ background: page, fontFamily: tel ? "Roboto, system-ui, sans-serif" : "system-ui, sans-serif" }}>
      <header
        className="sticky top-0 z-40 text-white"
        style={{ background: bar, boxShadow: tel ? "0 2px 2px rgba(0,0,0,.14),0 3px 1px -2px rgba(0,0,0,.2),0 1px 5px rgba(0,0,0,.12)" : "none", borderBottom: tel ? "none" : `3px solid ${accent}` }}
      >
        <div className="flex items-center gap-2 px-3 py-3">
          <button onClick={() => navigate("/admin")} className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
            <ArrowLeft size={14} /> J H Online Shop
          </button>
          <div className="flex-1 truncate text-center text-sm font-extrabold">{title}</div>
          <button
            onClick={async () => {
              await signOut();
              navigate("/admin/login");
            }}
            className="rounded-full bg-white/15 p-2"
            aria-label="logout"
          >
            <LogOut size={15} />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold ${isActive ? "bg-white" : "bg-white/10 text-white"}`}
              style={({ isActive }) => (isActive ? { color: bar } : undefined)}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl p-3">
        <Outlet />
      </main>
    </div>
  );
}
