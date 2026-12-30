import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, Sprout } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { Button } from "../../components/ui/Button";
import { GoogleButton } from "../../components/ui/GoogleButton";
import { Input } from "../../components/ui/Input";
import { LanguageToggle } from "../../components/ui/LanguageToggle";
import { TurnstileWidget } from "../../components/ui/TurnstileWidget";
import { registerApi } from "../../features/auth/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const TURNSTILE_SITE_KEY =
  (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() ?? "";

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  captcha?: string;
}

export default function SignupPage() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const passwordRules = useMemo(
    () => [
      {
        key: "length",
        label: isId ? "Minimal 8 karakter" : "At least 8 characters",
        met: password.length >= 8,
      },
      {
        key: "lower",
        label: isId ? "Huruf kecil (a-z)" : "Lowercase letter (a-z)",
        met: /[a-z]/.test(password),
      },
      {
        key: "upper",
        label: isId ? "Huruf besar (A-Z)" : "Uppercase letter (A-Z)",
        met: /[A-Z]/.test(password),
      },
      {
        key: "number",
        label: isId ? "Angka (0-9)" : "Number (0-9)",
        met: /\d/.test(password),
      },
    ],
    [password, isId],
  );

  const isPasswordValid = passwordRules.every((rule) => rule.met);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      next.fullName = isId
        ? "Nama lengkap minimal 2 karakter."
        : "Full name must be at least 2 characters.";
    }

    if (!trimmedEmail) {
      next.email = isId ? "Email wajib diisi." : "Email is required.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      next.email = isId
        ? "Format email tidak valid."
        : "Please enter a valid email address.";
    }

    if (!password) {
      next.password = isId ? "Kata sandi wajib diisi." : "Password is required.";
    } else if (!isPasswordValid) {
      next.password = isId
        ? "Kata sandi belum memenuhi semua syarat di bawah."
        : "Password does not meet all requirements below.";
    }

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      next.captcha = isId
        ? "Silakan selesaikan verifikasi keamanan Cloudflare terlebih dahulu."
        : "Please complete the Cloudflare security check first.";
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const nextErrors = validate();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);

    try {
      await registerApi({
        email: email.trim().toLowerCase(),
        password,
        fullName: fullName.trim(),
        captchaToken: captchaToken || undefined,
      });
      navigate("/login?registered=true");
    } catch (err) {
      const body = (
        err as { response?: { status: number; body?: { error?: { message?: string } } } }
      )?.response;
      const message = body?.body?.error?.message;

      if (TURNSTILE_SITE_KEY) {
        setCaptchaToken("");
        setCaptchaResetKey((k) => k + 1);
      }

      if (body?.status === 409) {
        const msg = message || (isId ? "Email sudah terdaftar." : "Email already registered.");
        setError(msg);
        setFieldErrors((prev) => ({ ...prev, email: msg }));
      } else {
        setError(
          message ||
            (isId
              ? "Pendaftaran gagal. Silakan coba lagi."
              : "Registration failed. Please try again."),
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

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              id="fullName"
              label={isId ? "Nama Lengkap" : "Full Name"}
              type="text"
              required
              autoComplete="name"
              value={fullName}
              error={fieldErrors.fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }
              }}
              placeholder={isId ? "Nama Anda" : "Your full name"}
            />

            <Input
              id="email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="you@example.com"
            />

            <div className="space-y-2">
              <div className="relative">
                <Input
                  id="password"
                  label={isId ? "Kata sandi" : "Password"}
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  error={fieldErrors.password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder={isId ? "Minimal 8 karakter" : "At least 8 characters"}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? isId
                        ? "Sembunyikan kata sandi"
                        : "Hide password"
                      : isId
                        ? "Tampilkan kata sandi"
                        : "Show password"
                  }
                  className="absolute right-3 top-[38px] inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-surface-warm hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <ul
                aria-label={isId ? "Syarat kata sandi" : "Password requirements"}
                className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5 text-xs"
              >
                {passwordRules.map((rule) => (
                  <li
                    key={rule.key}
                    className={`flex items-center gap-1.5 ${
                      rule.met ? "text-emerald-700" : "text-ink-subtle"
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        rule.met ? "text-emerald-600" : "text-line-strong"
                      }`}
                      aria-hidden="true"
                    />
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {TURNSTILE_SITE_KEY && (
              <div className="space-y-1.5 pt-1">
                <TurnstileWidget
                  siteKey={TURNSTILE_SITE_KEY}
                  language={isId ? "id" : "en"}
                  resetKey={captchaResetKey}
                  onVerify={(token) => {
                    setCaptchaToken(token);
                    setFieldErrors((prev) => ({ ...prev, captcha: undefined }));
                  }}
                  onExpire={() => setCaptchaToken("")}
                  onError={() => {
                    setCaptchaToken("");
                    setFieldErrors((prev) => ({
                      ...prev,
                      captcha: isId
                        ? "Verifikasi keamanan gagal dimuat. Muat ulang halaman."
                        : "Security verification failed to load. Please refresh.",
                    }));
                  }}
                />
                {fieldErrors.captcha && (
                  <p role="alert" className="text-center text-xs font-medium text-rose-600">
                    {fieldErrors.captcha}
                  </p>
                )}
              </div>
            )}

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
