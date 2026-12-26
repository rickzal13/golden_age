import { AlertCircle, ArrowLeft, CheckCircle2, Sprout } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { GoogleButton } from "../../components/ui/GoogleButton";
import { Input } from "../../components/ui/Input";
import { LanguageToggle } from "../../components/ui/LanguageToggle";
import { loginApi } from "../../features/auth/api";
import { useAuthStore } from "../../features/auth/store";

function getGoogleErrorMessage(code: string | null, isId: boolean): string {
  if (!code) return "";
  switch (code) {
    case "google_cancelled":
      return isId ? "Login Google dibatalkan." : "Google sign-in was cancelled.";
    case "google_not_configured":
      return isId
        ? "Login Google belum dikonfigurasi di server."
        : "Google sign-in is not configured on this server.";
    case "google_email_unverified":
      return isId
        ? "Email akun Google Anda belum terverifikasi."
        : "Your Google email address is not verified.";
    case "google_invalid_state":
      return isId
        ? "Sesi login Google kedaluwarsa. Silakan coba lagi."
        : "Google sign-in session expired. Please try again.";
    default:
      return isId
        ? "Login Google gagal. Silakan coba lagi."
        : "Google sign-in failed. Please try again.";
  }
}

export default function LoginPage() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const registered = searchParams.get("registered") === "true";
  const oauthError = getGoogleErrorMessage(searchParams.get("error"), isId);
  const displayError = error || oauthError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await loginApi(email, password);
      setAuth(res.data.user, res.data.accessToken);
      navigate("/dashboard");
    } catch (err) {
      const body = (err as { response?: { status: number; body?: unknown } })?.response;
      if (body?.status === 401) {
        setError(isId ? "Email atau kata sandi salah." : "Invalid email or password.");
      } else {
        setError(isId ? "Terjadi kesalahan. Silakan coba lagi." : "An error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isId ? "Kembali" : "Back to home"}
        </Link>
        <LanguageToggle />
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
              <Sprout className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">
              {isId ? "Masuk ke Golden Age" : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {isId
                ? "Lanjutkan memantau tumbuh kembang si kecil."
                : "Sign in to continue tracking your child's journey."}
            </p>
          </div>

          {registered && (
            <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isId
                  ? "Akun berhasil dibuat. Silakan masuk."
                  : "Account created successfully. Please sign in."}
              </span>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="mt-6">
            <GoogleButton label={isId ? "Lanjutkan dengan Google" : "Continue with Google"} />
          </div>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <span className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
              {isId ? "atau dengan email" : "or with email"}
            </span>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <Input
              id="password"
              label={isId ? "Kata sandi" : "Password"}
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isId ? "Masukkan kata sandi" : "Enter your password"}
            />

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline"
              >
                {isId ? "Lupa kata sandi?" : "Forgot password?"}
              </Link>
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full">
              {loading ? (isId ? "Sedang masuk…" : "Signing in…") : isId ? "Masuk" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            {isId ? "Belum punya akun? " : "Don't have an account? "}
            <Link
              to="/signup"
              className="font-semibold text-teal-700 hover:text-teal-800 hover:underline"
            >
              {isId ? "Daftar sekarang" : "Sign up"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
