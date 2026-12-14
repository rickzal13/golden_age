import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { ChildProvider } from "./ChildContext";
const items = [
  { label: "Dashboard", path: "/dashboard", icon: "◫" },
  { label: "My Children", path: "/children", icon: "♡" },
  { label: "Milestones", path: "/milestones", icon: "★" },
  { label: "KPSP Screening", path: "/kpsp", icon: "✓" },
  { label: "Nutrition", path: "/nutrition", icon: "🥣" },
  { label: "Medical", path: "/medical", icon: "🩺" },
  { label: "Vaccinations", path: "/vaccinations", icon: "✚" },
  { label: "Profile", path: "/profile", icon: "◉" },
];
export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (pathname) dialog.current?.close();
  }, [pathname]);
  const active = pathname.includes("/vaccinations")
    ? "/vaccinations"
    : pathname.includes("/medical")
      ? "/medical"
      : pathname.includes("/nutrition")
        ? "/nutrition"
        : pathname.includes("/kpsp")
          ? "/kpsp"
          : pathname.includes("/milestones")
            ? "/milestones"
            : pathname.startsWith("/children")
              ? "/children"
              : pathname;
  const navigation = (
    <div className="flex h-full flex-col gap-8 bg-teal-900 p-8 text-white">
      <Link to="/dashboard" className="text-2xl font-bold">
        Golden Age
        <span className="mt-2 block text-sm font-normal text-teal-200">Growing together</span>
      </Link>
      <nav aria-label="Main navigation" className="space-y-2">
        {items.map((i) => (
          <Link
            key={i.path}
            to={i.path}
            aria-current={active === i.path ? "page" : undefined}
            className={`flex items-center gap-4 rounded-xl p-4 text-sm font-medium focus-visible:outline focus-visible:outline-2 ${active === i.path ? "bg-teal-700 text-white" : "text-teal-100 hover:bg-teal-800"}`}
          >
            <span aria-hidden="true">{i.icon}</span>
            {i.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto space-y-4 border-t border-teal-700 pt-8">
        <p className="truncate font-medium">{user?.fullName}</p>
        <button
          type="button"
          disabled={busy}
          className="text-sm text-teal-100 disabled:opacity-50"
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await logout();
            } catch {
              setError("Sign out failed. Please retry.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Signing out…" : "Sign Out"}
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
  return (
    <ChildProvider>
      <div className="min-h-screen bg-gray-50">
        <a href="#main-content" className="sr-only focus:not-sr-only">
          Skip to content
        </a>
        <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{navigation}</aside>
        <dialog
          ref={dialog}
          aria-label="Navigation"
          onKeyDown={(e) => {
            if (e.key === "Escape") dialog.current?.close();
          }}
          className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-80 max-w-full p-0 backdrop:bg-black/30"
          onClick={(e) => {
            if (e.target === e.currentTarget) dialog.current?.close();
          }}
        >
          <button
            type="button"
            className="absolute right-4 top-4 p-2 text-white"
            onClick={() => dialog.current?.close()}
            aria-label="Close menu"
          >
            ×
          </button>
          {navigation}
        </dialog>
        <div className="lg:pl-64">
          <header className="flex items-center justify-between border-b border-gray-100 bg-white px-8 py-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                className="rounded-xl bg-teal-50 p-2 text-teal-800 lg:hidden"
                onClick={() => dialog.current?.showModal()}
                aria-label="Open menu"
              >
                ☰
              </button>
              <p className="font-semibold text-gray-900">
                {items.find((i) => i.path === active)?.label ?? "Golden Age"}
              </p>
            </div>
            <span className="text-sm text-gray-500">Welcome, {user?.fullName?.split(" ")[0]}</span>
          </header>
          <main id="main-content">{children}</main>
        </div>
      </div>
    </ChildProvider>
  );
}
