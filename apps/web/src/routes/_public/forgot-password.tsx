import { ArrowLeft, KeyRound, Mail, Sprout } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { LanguageToggle } from "../../components/ui/LanguageToggle";

export default function ForgotPasswordPage() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";

  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isId ? "Kembali ke halaman masuk" : "Back to sign in"}
        </Link>
        <LanguageToggle />
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">
            {isId ? "Reset Kata Sandi" : "Reset Password"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            {isId
              ? "Fitur reset kata sandi otomatis melalui email akan hadir pada pembaruan berikutnya."
              : "Self-service password reset via email will be available in an upcoming update."}
          </p>
          <div className="mt-6 rounded-2xl border border-line bg-surface-warm p-4 text-sm text-ink-muted">
            <p>
              {isId
                ? "Jika akun Anda terhubung dengan Google, Anda dapat langsung masuk melalui tombol Google."
                : "If your account is connected with Google, you can sign in directly with Google."}
            </p>
            <a
              href="mailto:support@goldenage.app"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              support@goldenage.app
            </a>
          </div>

          <Link
            to="/login"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
          >
            <Sprout className="h-4 w-4" aria-hidden="true" />
            {isId ? "Kembali ke Login" : "Return to Sign In"}
          </Link>
        </div>
      </div>
    </div>
  );
}
