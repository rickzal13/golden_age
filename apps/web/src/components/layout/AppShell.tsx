import { useQuery } from "@tanstack/react-query";
import {
  Baby,
  Blocks,
  ClipboardCheck,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Syringe,
  UserCircle,
  Utensils,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";
import { getMyAiAccessApi } from "../../features/ai-access/api";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { ChildSelector } from "../ui/ChildSelector";
import { LanguageToggle } from "../ui/LanguageToggle";
import { useToast } from "../ui/Toast";
import { ChildProvider } from "./ChildContext";

const navItems = [
  { key: "dashboard", path: "/dashboard", icon: LayoutDashboard },
  { key: "children", path: "/children", icon: Baby },
  { key: "milestones", path: "/milestones", icon: Sparkles },
  { key: "stimulation", path: "/stimulation", icon: HeartHandshake },
  { key: "play", path: "/play", icon: Blocks },
  { key: "kpsp", path: "/kpsp", icon: ClipboardCheck },
  { key: "nutrition", path: "/nutrition", icon: Utensils },
  { key: "medical", path: "/medical", icon: Stethoscope },
  { key: "vaccinations", path: "/vaccinations", icon: Syringe },
  { key: "profile", path: "/profile", icon: UserCircle },
] as const;

const adminNavItem = { key: "adminAi", path: "/admin/ai-access", icon: ShieldCheck } as const;

const mobilePrimaryKeys = new Set<string>(["dashboard", "children", "milestones", "vaccinations"]);
const mobileSecondaryKeys = new Set<string>(["stimulation", "play", "kpsp", "nutrition", "medical", "profile"]);

function resolveActivePath(pathname: string): string {
  if (pathname.startsWith("/admin")) return "/admin/ai-access";
  if (pathname.includes("/vaccinations")) return "/vaccinations";
  if (pathname.includes("/medical")) return "/medical";
  if (pathname.includes("/nutrition")) return "/nutrition";
  if (pathname.includes("/kpsp")) return "/kpsp";
  if (pathname.includes("/stimulation")) return "/stimulation";
  if (pathname.includes("/play")) return "/play";
  if (pathname.includes("/milestones")) return "/milestones";
  if (pathname.startsWith("/children")) return "/children";
  return pathname;
}

function getChildSubRoute(pathname: string): string | null {
  const match = pathname.match(/^\/children\/[^/]+(\/.*)?$/);
  if (!match) return null;
  if (pathname === "/children/new") return null;
  return match[1] ?? "";
}

function ShellContent({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  const aiAccessQuery = useQuery({
    queryKey: ["ai-access-me"],
    queryFn: getMyAiAccessApi,
    enabled: !!user,
    retry: false,
  });
  const isSuperAdmin = aiAccessQuery.data?.data?.isSuperAdmin === true;
  const visibleNavItems = isSuperAdmin ? [...navItems, adminNavItem] : [...navItems];

  const mobileMoreItems = [
    ...navItems.filter((i) => mobileSecondaryKeys.has(i.key)),
    ...(isSuperAdmin ? [adminNavItem] : []),
  ];

  useEffect(() => {
    if (pathname) setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const active = resolveActivePath(pathname);
  const activeItem = visibleNavItems.find((i) => i.path === active);
  const isSecondaryActive =
    activeItem !== undefined && !mobilePrimaryKeys.has(activeItem.key);
  const mobilePrimaryItems = navItems.filter((i) => mobilePrimaryKeys.has(i.key));

  const handleChildChange = (newChildId: string) => {
    const subRoute = getChildSubRoute(pathname);
    if (subRoute !== null) {
      navigate(`/children/${newChildId}${subRoute}`);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setError("");
    try {
      await logout();
    } catch {
      const msg = t("common.signOutFailed");
      setError(msg);
      showToast(msg, "error");
    } finally {
      setBusy(false);
    }
  };

  const userInitial = user?.fullName?.trim().slice(0, 1).toUpperCase() ?? "U";

  const sidebarContent = (
    <div className="flex h-full flex-col gap-6 bg-surface p-6 text-ink">
      <Link to="/dashboard" className="flex items-center gap-3 px-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
          <Sprout className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <span className="block text-base font-bold leading-tight text-ink">
            {t("app.name")}
          </span>
          <span className="block text-xs text-ink-subtle">{t("app.tagline")}</span>
        </div>
      </Link>

      <nav aria-label={t("nav.mainNavigation")} className="flex-1 space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 ${
                isActive
                  ? "bg-teal-50 text-teal-800"
                  : "text-ink-muted hover:bg-surface-warm hover:text-ink"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? "text-teal-700" : "text-ink-subtle"}`}
                aria-hidden="true"
              />
              <span>{t(`nav.${item.key}`)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-4 border-t border-line pt-4">
        <div className="flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
            {userInitial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
            <p className="truncate text-xs text-ink-subtle">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {busy ? t("common.signingOut") : t("common.signOut")}
        </button>
        {error && (
          <p role="alert" className="px-2 text-xs font-medium text-rose-600">
            {error}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a href="#main-content" className="sr-only focus:not-sr-only">
        {t("nav.skipToContent")}
      </a>

      {/* Desktop light sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile "More" Bottom Sheet (matching Flutter AppShell) */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <button
            type="button"
            aria-label={t("nav.closeMenu")}
            className="fixed inset-0 bg-teal-900/30 backdrop-blur-xs"
            onClick={() => setMoreOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isId ? "Menu Lainnya" : "More Features"}
            className="safe-area-pb relative z-10 w-full rounded-t-3xl border-t border-line bg-surface shadow-xl"
          >
            <div className="px-4 pb-5 pt-3">
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong" />
              <div className="mb-3 flex items-center justify-between gap-3 px-2">
                <h2 className="text-base font-bold text-ink">
                  {isId ? "Menu Lainnya" : "More Features"}
                </h2>
              </div>
              <nav aria-label={isId ? "Menu Lainnya" : "More Features"} className="space-y-1">
                {mobileMoreItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = active === item.path;
                  const label =
                    item.key === "profile"
                      ? isId
                        ? "Profil & Keluarga"
                        : "Profile & Family"
                      : t(`nav.${item.key}`);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setMoreOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                        isActive
                          ? "bg-teal-50 text-teal-800"
                          : "text-ink hover:bg-surface-warm"
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Global sticky top bar with ChildSelector context switcher */}
        <header className="safe-area-pt sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
          <div className="flex items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8 lg:py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                to="/dashboard"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white lg:hidden"
                aria-label={t("app.name")}
              >
                <Sprout className="h-4 w-4" aria-hidden="true" />
              </Link>
              <p className="hidden truncate text-base font-semibold text-ink lg:block">
                {activeItem ? t(`nav.${activeItem.key}`) : t("app.name")}
              </p>
              <ChildSelector variant="header" onChange={handleChildChange} />
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="lg:hidden">
                <LanguageToggle compact />
              </div>
              <div className="hidden lg:block">
                <LanguageToggle />
              </div>
              <span className="hidden text-sm text-ink-muted md:inline">
                {t("common.welcome", { name: user?.fullName?.split(" ")[0] ?? "" })}
              </span>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label={t("nav.mainNavigation")}
        className="safe-area-pb fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      >
        <div className="grid grid-cols-5 px-2 py-1.5">
          {mobilePrimaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition-colors ${
                  isActive ? "font-bold text-teal-700" : "font-medium text-ink-subtle hover:text-ink"
                }`}
              >
                <span
                  className={`flex items-center justify-center rounded-full px-3 py-1 transition-colors ${
                    isActive ? "bg-teal-50 text-teal-700" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="truncate">{t(`nav.${item.key}`)}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-label={t("nav.openMenu")}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition-colors ${
              isSecondaryActive
                ? "font-bold text-teal-700"
                : "font-medium text-ink-subtle hover:text-ink"
            }`}
          >
            <span
              className={`flex items-center justify-center rounded-full px-3 py-1 transition-colors ${
                isSecondaryActive ? "bg-teal-50 text-teal-700" : ""
              }`}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>{t("nav.more")}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ChildProvider>
      <ShellContent>{children}</ShellContent>
    </ChildProvider>
  );
}
