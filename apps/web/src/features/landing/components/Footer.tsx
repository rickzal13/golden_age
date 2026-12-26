import { Sprout } from "lucide-react";
import { useTranslation } from "react-i18next";

export function Footer({ id }: { id?: string }) {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";

  return (
    <footer id={id} className="border-t border-line bg-surface px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
              <Sprout className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Golden Age</p>
              <p className="text-xs text-ink-subtle">
                {isId ? "Pemantauan tumbuh kembang anak" : "Child growth & development tracking"}
              </p>
            </div>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-muted"
          >
            <a href="#about" className="transition-colors hover:text-teal-700">
              {isId ? "Tentang" : "About"}
            </a>
            <a href="#features" className="transition-colors hover:text-teal-700">
              {isId ? "Fitur" : "Features"}
            </a>
            <a href="#telegram" className="transition-colors hover:text-teal-700">
              Telegram
            </a>
            <a href="#faq" className="transition-colors hover:text-teal-700">
              FAQ
            </a>
            <a href="#contact" className="transition-colors hover:text-teal-700">
              {isId ? "Kontak" : "Contact"}
            </a>
          </nav>
        </div>
        <p className="mt-8 border-t border-line pt-6 text-center text-xs text-ink-subtle">
          &copy; {new Date().getFullYear()} Golden Age.{" "}
          {isId ? "Seluruh hak cipta dilindungi." : "All rights reserved."}
        </p>
      </div>
    </footer>
  );
}
