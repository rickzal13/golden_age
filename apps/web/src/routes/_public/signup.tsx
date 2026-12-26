import { AlertCircle, ArrowLeft, Sprout } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { Button } from "../../components/ui/Button";
import { GoogleButton } from "../../components/ui/GoogleButton";
import { Input } from "../../components/ui/Input";
import { LanguageToggle } from "../../components/ui/LanguageToggle";
import { registerApi } from "../../features/auth/api";

export default function SignupPage() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await registerApi({ email, password, fullName });
      navigate("/login?registered=true");
    } catch (err) {
      const body = (
        err as { response?: { status: number; body?: { error?: { message?: string } } } }
      )?.response;
      const message = body?.body?.error?.message;

      if (body?.status === 409) {
        setError(
          message || (isId ? "Email sudah terdaftar." : "Email already registered."),
        );
      } else {
        setError(
          message || (isId ? "Pendaftaran gagal. Silakan coba lagi." : "Registration failed. Please try again."),
        );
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
              {isId ? "Buat Akun Orang Tua" : "Create your account"}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {isId
                ? "Mulai pantau tumbuh kembang anak dengan tenang."
                : "Start tracking your child's growth and development."}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">
            <GoogleButton label={isId ? "Daftar dengan Google" : "Continue with Google"} />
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
              id="fullName"
              label={isId ? "Nama Lengkap" : "Full Name"}
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isId ? "Nama Anda" : "Your full name"}
            />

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
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isId ? "Minimal 8 karakter" : "At least 8 characters"}
            />

            <Button type="submit" size="lg" loading={loading} className="w-full">
              {loading
                ? isId
                  ? "Membuat akun…"
                  : "Creating account…"
                : isId
                  ? "Buat akun"
                  : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            {isId ? "Sudah punya akun? " : "Already have an account? "}
            <Link
              to="/login"
              className="font-semibold text-teal-700 hover:text-teal-800 hover:underline"
            >
              {isId ? "Masuk" : "Sign in"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
