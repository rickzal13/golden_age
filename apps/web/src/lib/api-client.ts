import ky from "ky";

let refreshInFlight: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch("/api/v1/auth/refresh", {
          method: "POST",
          credentials: "include",
        });
        if (!res.ok) return null;
        const payload = (await res.json()) as {
          accessToken?: string;
          data?: { accessToken?: string };
        };
        const nextToken = payload.data?.accessToken ?? payload.accessToken ?? null;
        if (nextToken) {
          localStorage.setItem("accessToken", nextToken);
        }
        return nextToken;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

function redirectToLoginIfNeeded() {
  const path = window.location.pathname;
  if (path !== "/login" && path !== "/auth/callback") {
    window.location.href = "/login";
  }
}

export const apiClient = ky.create({
  prefixUrl: `${window.location.origin}/`,
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
  },
  hooks: {
    beforeRequest: [
      (request) => {
        const token = localStorage.getItem("accessToken");
        if (token) {
          request.headers.set("Authorization", `Bearer ${token}`);
        }
        request.headers.set("X-Request-Id", crypto.randomUUID());
      },
    ],
    afterResponse: [
      async (request, _options, response) => {
        if (response.status !== 401) return response;

        if (request.headers.get("X-Auth-Retried") === "1") {
          localStorage.removeItem("accessToken");
          redirectToLoginIfNeeded();
          return response;
        }

        const nextToken = await refreshAccessToken();
        if (nextToken) {
          request.headers.set("Authorization", `Bearer ${nextToken}`);
          request.headers.set("X-Auth-Retried", "1");
          return ky(request);
        }

        localStorage.removeItem("accessToken");
        redirectToLoginIfNeeded();
        return response;
      },
    ],
  },
});
