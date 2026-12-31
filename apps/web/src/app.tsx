import { QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Outlet, Route, Routes, useLocation } from "react-router";
import { AppShell } from "./components/layout/AppShell";
import { AuthGuard } from "./components/layout/AuthGuard";
import { ToastProvider } from "./components/ui/Toast";
import { getProfileApi } from "./features/auth/api";
import { useAuthStore } from "./features/auth/store";
import { refreshAccessToken } from "./lib/api-client";
import { queryClient } from "./lib/query-client";

import ChildDetailPage from "./routes/_auth/children/$childId";
import GrowthChartPage from "./routes/_auth/children/growth/chart";
import ChildGrowthPage from "./routes/_auth/children/growth/page";
import KpspPage from "./routes/_auth/children/kpsp";
import ChildrenListPage from "./routes/_auth/children/list";
import MedicalPage from "./routes/_auth/children/medical";
import MilestonesPage from "./routes/_auth/children/milestones";
import AddChildPage from "./routes/_auth/children/new";
import NutritionPage from "./routes/_auth/children/nutrition";
import VaccinationsPage from "./routes/_auth/children/vaccinations";
import DashboardPage from "./routes/_auth/dashboard";
import KpspEntry from "./routes/_auth/kpsp-entry";
import MedicalEntry from "./routes/_auth/medical-entry";
import MilestonesEntry from "./routes/_auth/milestones-entry";
import NutritionEntry from "./routes/_auth/nutrition-entry";
import ProfilePage from "./routes/_auth/profile";
import VaccinationsEntry from "./routes/_auth/vaccinations-entry";
import AuthCallbackPage from "./routes/_public/auth-callback";
import ForgotPasswordPage from "./routes/_public/forgot-password";
import HomePage from "./routes/_public/home";
import LoginPage from "./routes/_public/login";
import SignupPage from "./routes/_public/signup";

const PlayEntry = lazy(() => import("./routes/_auth/play-entry"));
const StimulationEntry = lazy(() => import("./routes/_auth/stimulation-entry"));
const StimulationPage = lazy(() => import("./routes/_auth/children/stimulation"));
const PlayPage = lazy(() => import("./routes/_auth/children/play"));
const PlayBankPage = lazy(() => import("./routes/_auth/children/play-bank"));
const PlayGamesPage = lazy(() => import("./routes/_auth/children/play-games"));
const PlayStoriesPage = lazy(() => import("./routes/_auth/children/play-stories"));
const AdminAiAccessPage = lazy(() => import("./routes/_auth/admin/ai-access"));

const PUBLIC_PATHS = new Set(["/", "/login", "/signup", "/forgot-password", "/auth/callback"]);

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { setAuth, clearAuth, setLoading, isAuthenticated, user } = useAuthStore();
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;

    if (pathname === "/auth/callback") {
      setLoading(false);
      return;
    }

    if (isAuthenticated && !user) {
      const token = useAuthStore.getState().accessToken;
      if (!token) {
        clearAuth();
        return;
      }
      getProfileApi()
        .then((res) => {
          if (cancelled) return;
          const latestToken =
            localStorage.getItem("accessToken") ?? useAuthStore.getState().accessToken ?? token;
          setAuth(res.data, latestToken);
        })
        .catch(() => {
          if (!cancelled) clearAuth();
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else if (!isAuthenticated && !PUBLIC_PATHS.has(pathname)) {
      (async () => {
        const nextToken = await refreshAccessToken();
        if (cancelled) return;
        if (!nextToken) {
          setLoading(false);
          return;
        }
        try {
          const res = await getProfileApi();
          if (!cancelled) setAuth(res.data, nextToken);
        } catch {
          if (!cancelled) clearAuth();
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [pathname, isAuthenticated, user, setAuth, clearAuth, setLoading]);

  return <>{children}</>;
}

function AuthLayout() {
  return (
    <AuthGuard>
      <AppShell>
        <Suspense
          fallback={
            <div className="p-8 text-center text-sm text-ink-muted">Loading…</div>
          }
        >
          <Outlet />
        </Suspense>
      </AppShell>
    </AuthGuard>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AuthInitializer>
            <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Authenticated routes — wrapped in AppShell layout */}
            <Route element={<AuthLayout />}>
              <Route path="/vaccinations" element={<VaccinationsEntry />} />
              <Route path="/milestones" element={<MilestonesEntry />} />
              <Route path="/play" element={<PlayEntry />} />
              <Route path="/stimulation" element={<StimulationEntry />} />
              <Route path="/kpsp" element={<KpspEntry />} />
              <Route path="/nutrition" element={<NutritionEntry />} />
              <Route path="/medical" element={<MedicalEntry />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/admin/ai-access" element={<AdminAiAccessPage />} />
              <Route path="/children" element={<ChildrenListPage />} />
              <Route path="/children/new" element={<AddChildPage />} />
              <Route path="/children/:childId/vaccinations" element={<VaccinationsPage />} />
              <Route path="/children/:childId/milestones" element={<MilestonesPage />} />
              <Route path="/children/:childId/play" element={<PlayPage />} />
              <Route path="/children/:childId/stimulation" element={<StimulationPage />} />
              <Route path="/children/:childId/play/bank" element={<PlayBankPage />} />
              <Route path="/children/:childId/play/games" element={<PlayGamesPage />} />
              <Route path="/children/:childId/play/stories" element={<PlayStoriesPage />} />
              <Route path="/children/:childId/kpsp" element={<KpspPage />} />
              <Route path="/children/:childId/nutrition" element={<NutritionPage />} />
              <Route path="/children/:childId/medical" element={<MedicalPage />} />
              <Route path="/children/:childId" element={<ChildDetailPage />} />
              <Route path="/children/:childId/growth" element={<ChildGrowthPage />} />
              <Route
                path="/children/:childId/growth/chart/:chartType"
                element={<GrowthChartPage />}
              />
            </Route>
          </Routes>
        </AuthInitializer>
      </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
