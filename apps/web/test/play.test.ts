import { afterEach, describe, expect, it } from "bun:test";
import { Window } from "happy-dom";

const window = new Window({ url: "http://localhost:5173" });
Object.assign(globalThis, {
  window,
  document: window.document,
  localStorage: window.localStorage,
  navigator: window.navigator,
  HTMLElement: window.HTMLElement,
});

const { createElement: h } = await import("react");
const { render, cleanup, waitFor, fireEvent } = await import("@testing-library/react");
const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
const { MemoryRouter, Route, Routes } = await import("react-router");
const { ChildProvider } = await import("../src/components/layout/ChildContext");
const { ParentGateModal } = await import("../src/components/ui/ParentGateModal");
const { default: PlayPage } = await import("../src/routes/_auth/children/play");
const { default: PlayEntry } = await import("../src/routes/_auth/play-entry");

const originalFetch = globalThis.fetch;

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
});

describe("Play & Learn UI", () => {
  it("renders Playbook recommendations, under-2 WHO notice, and logs a play session", async () => {
    const overview = {
      childAgeMonths: 18,
      ageRange: "18-24",
      isUnderTwo: true,
      recommended: [
        {
          id: "a1",
          code: "PL:18-24:LG-01",
          ageRange: "18-24",
          domain: "language",
          titleId: "Membaca Buku Gambar",
          titleEn: "Picture Book Chat",
          summaryId: "Ajak anak menunjuk gambar",
          summaryEn: "Invite toddler to point at pictures",
          stepsId: ["Duduk nyaman"],
          stepsEn: ["Sit comfortably"],
          materialsId: "Buku",
          materialsEn: "Book",
          whyItMattersId: "Melatih kosakata",
          whyItMattersEn: "Builds vocabulary",
          durationMinutes: 8,
          milestoneCodes: [],
          mode: "offline",
        },
      ],
      catalog: [],
      priorityDomains: ["language"],
      recentLogs: [],
      weeklySummary: {
        sessionsCount: 2,
        totalMinutes: 16,
        domainCounts: { gross_motor: 0, fine_motor: 0, language: 2, social_emotional: 0 },
        topDomains: ["language"],
      },
      preferences: {
        dailyTelegramPlay: false,
        screenTimeLimitMinutes: 10,
      },
    };

    let posted = false;
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = input instanceof Request ? input.url : String(input);
        const method = input instanceof Request ? input.method : (init?.method ?? "GET");
        if (url.includes("/play/logs") && method === "POST") {
          posted = true;
          return Response.json({
            data: {
              ...overview,
              weeklySummary: { ...overview.weeklySummary, sessionsCount: 3, totalMinutes: 24 },
            },
          });
        }
        if (url.endsWith("/play")) {
          return Response.json({ data: overview });
        }
        if (url.endsWith("/children/c1")) {
          return Response.json({ data: { name: "Shafa", dateOfBirth: "2025-05-30" } });
        }
        return Response.json({ data: [{ id: "c1", name: "Shafa", dateOfBirth: "2025-05-30" }] });
      },
      { preconnect: originalFetch.preconnect },
    );

    const view = render(
      h(
        QueryClientProvider,
        { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
        h(
          MemoryRouter,
          { initialEntries: ["/children/c1/play"] },
          h(
            ChildProvider,
            null,
            h(Routes, null, h(Route, { path: "/children/:childId/play", element: h(PlayPage) })),
          ),
        ),
      ),
    );

    await waitFor(() => expect(view.getByText("Picture Book Chat")).toBeTruthy());
    expect(view.getByText(/WHO: Screen-free/)).toBeTruthy();

    fireEvent.click(view.getByRole("button", { name: "Tried" }));
    await waitFor(() => expect(posted).toBe(true));
  });

  it("offers Add Child on /play entry when empty", async () => {
    globalThis.fetch = Object.assign(async () => Response.json({ data: [] }), {
      preconnect: originalFetch.preconnect,
    });

    const view = render(
      h(
        QueryClientProvider,
        { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
        h(MemoryRouter, null, h(ChildProvider, null, h(PlayEntry))),
      ),
    );

    await waitFor(() =>
      expect(view.getByText("Add Child →").getAttribute("href")).toBe("/children/new"),
    );
  });

  it("validates ParentGateModal math challenge", () => {
    let unlocked = false;
    const view = render(
      h(ParentGateModal, {
        onUnlock: () => {
          unlocked = true;
        },
        onClose: () => {},
      }),
    );

    const text = view.container.textContent || "";
    const match = text.match(/(\d+)\s*\+\s*(\d+)\s*=\s*\?/);
    expect(match).not.toBeNull();
    const expected = Number(match![1]) + Number(match![2]);

    const input = view.getByLabelText("Answer") as HTMLInputElement;
    fireEvent.change(input, { target: { value: String(expected + 1) } });
    fireEvent.click(view.getByRole("button", { name: "Unlock" }));
    expect(unlocked).toBe(false);
    expect(view.getByRole("alert")).toBeTruthy();

    fireEvent.change(input, { target: { value: String(expected) } });
    fireEvent.click(view.getByRole("button", { name: "Unlock" }));
    expect(unlocked).toBe(true);
  });
});
