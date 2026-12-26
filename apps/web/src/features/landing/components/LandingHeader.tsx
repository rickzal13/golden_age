import { Menu, Sprout, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { LanguageToggle } from "../../../components/ui/LanguageToggle";

const navItems = [
  { id: "home", en: "Home", idLabel: "Beranda" },
  { id: "about", en: "About", idLabel: "Tentang" },
  { id: "features", en: "Features", idLabel: "Fitur" },
  { id: "play-learn", en: "Play & Learn", idLabel: "Bermain" },
  { id: "telegram", en: "Telegram", idLabel: "Telegram" },
  { id: "workflow", en: "How It Works", idLabel: "Cara Kerja" },
  { id: "faq", en: "FAQ", idLabel: "FAQ" },
] as const;

export function LandingHeader() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActiveSection(e.target.id);
            break;
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 },
    );
    for (const n of navItems) {
      const el = document.getElementById(n.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const scrollTo = useCallback((id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      window.history.replaceState(null, "", `#${id}`);
    }
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors ${
        scrolled
          ? "border-line bg-surface/95 backdrop-blur-md"
          : "border-transparent bg-canvas/90 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => scrollTo("home")}
          className="flex shrink-0 items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold text-ink">Golden Age</span>
            <span className="hidden text-[11px] text-ink-subtle sm:block">
              {isId ? "Tumbuh bersama" : "Growing together"}
            </span>
          </span>
        </button>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                activeSection === item.id
                  ? "bg-teal-50 text-teal-800"
                  : "text-ink-muted hover:bg-surface-warm hover:text-ink"
              }`}
            >
              {isId ? item.idLabel : item.en}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageToggle />
          <Link
            to="/login"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
          >
            {isId ? "Masuk" : "Sign In"}
          </Link>
          <Link
            to="/signup"
            className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
          >
            {isId ? "Mulai Gratis" : "Get Started"}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted transition-colors hover:text-ink lg:hidden"
          aria-expanded={mobileOpen}
          aria-label={isId ? "Buka menu navigasi" : "Toggle navigation menu"}
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 pb-6 pt-3 sm:px-6 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className={`rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  activeSection === item.id
                    ? "bg-teal-50 text-teal-800"
                    : "text-ink-muted hover:bg-surface-warm hover:text-ink"
                }`}
              >
                {isId ? item.idLabel : item.en}
              </button>
            ))}
          </nav>
          <div className="mt-4 flex justify-center border-t border-line pt-4">
            <LanguageToggle />
          </div>
          <div className="mt-4 flex gap-3">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-center text-sm font-semibold text-ink hover:bg-surface-warm"
            >
              {isId ? "Masuk" : "Sign In"}
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-xl bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-700"
            >
              {isId ? "Mulai Gratis" : "Get Started"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
