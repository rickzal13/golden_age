import { Loader2, Sprout } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { getProfileApi, refreshAccessTokenApi } from "../../features/auth/api";
import { useAuthStore } from "../../features/auth/store";

export default function AuthCallbackPage() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const navigate = useNavigate();
  const { setAuth, clearAuth } = useAuthStore();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      try {
        const accessToken = await refreshAccessTokenApi();
        localStorage.setItem("accessToken", accessToken);
        const profile = await getProfileApi();
        setAuth(profile.data, accessToken);
        navigate("/dashboard", { replace: true });
      } catch {
        clearAuth();
        navigate("/login?error=google_auth_failed", { replace: true });
      }
    })();
  }, [setAuth, clearAuth, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center">
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface px-8 py-10 shadow-sm">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
          <Sprout className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden="true" />
          <span>{isId ? "Menyelesaikan login Google…" : "Completing Google sign-in…"}</span>
        </div>
        <p className="text-xs text-ink-subtle">
          {isId ? "Mohon tunggu sebentar." : "Please wait a moment."}
        </p>
      </div>
    </div>
  );
}
