import { afterEach, expect, it } from "bun:test";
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
const { KpspStatusBadge } = await import("../src/components/ui/KpspStatusBadge");
const { default: KpspPage } = await import("../src/routes/_auth/children/kpsp");
const { default: KpspEntry } = await import("../src/routes/_auth/kpsp-entry");

const originalFetch = globalThis.fetch;

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
});

it("renders KPSP interpretation badge with score", () => {
  const view = render(
    h(KpspStatusBadge, {
      interpretation: "appropriate",
      yesCount: 9,
      totalQuestions: 10,
    }),
  );
  expect(view.getByText(/Sesuai \(S\) — Skor 9\/10/)).toBeTruthy();
});

it("renders KPSP questionnaire, red flags, and switches to stimulation tab", async () => {
  const mockOverview = {
    childAgeMonths: 9,
    recommendedKpspAge: 9,
    questionGroups: [
      {
        ageMonths: 9,
        label: "9 Bulan",
        questions: [
          {
            id: "q1",
            ageMonths: 9,
            questionNumber: 1,
            domain: "gross_motor",
            questionText: "Apakah bayi dapat duduk sendiri dengan seimbang?",
            instructionText: null,
          },
          {
            id: "q2",
            ageMonths: 9,
            questionNumber: 2,
            domain: "language",
            questionText: "Apakah bayi mengoceh 'mama' atau 'dada'?",
            instructionText: null,
          },
        ],
      },
    ],
    screenings: [],
    latestScreening: null,
    redFlags: [
      {
        milestoneId: "m1",
        code: "MS:0-3:GM-01",
        title: "Mengangkat Kepala Sejenak",
        domain: "gross_motor",
        domainLabel: "Motorik Kasar",
        ageRange: "0-3",
        expectedMaxMonths: 3,
        severity: "high",
        message:
          'Kemampuan "Mengangkat Kepala Sejenak" (Motorik Kasar) umumnya tercapai hingga usia 3 bulan.',
      },
    ],
    stimulationTips: [
      {
        id: "stim-1",
        domain: "gross_motor",
        domainLabel: "Motorik Kasar",
        title: "Bermain Merangkak",
        activity: "Letakkan bola di luar jangkauan.",
      },
    ],
  };

  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.endsWith("/kpsp")) {
        return Response.json({ data: mockOverview });
      }
      if (url.endsWith("/children/c1")) {
        return Response.json({ data: { name: "Budi", dateOfBirth: "2026-01-01" } });
      }
      return Response.json({ data: [{ id: "c1", name: "Budi", dateOfBirth: "2026-01-01" }] });
    },
    { preconnect: originalFetch.preconnect },
  );

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(
        MemoryRouter,
        { initialEntries: ["/children/c1/kpsp"] },
        h(
          ChildProvider,
          null,
          h(Routes, null, h(Route, { path: "/children/:childId/kpsp", element: h(KpspPage) })),
        ),
      ),
    ),
  );

  await waitFor(() =>
    expect(view.getByText(/1 Tanda Bahaya \(Red Flag\) Terdeteksi/)).toBeTruthy(),
  );
  expect(view.getByText(/Apakah bayi dapat duduk sendiri dengan seimbang\?/)).toBeTruthy();

  fireEvent.click(view.getByText(/Panduan Stimulasi/));
  expect(view.getByText("Bermain Merangkak")).toBeTruthy();
});

it("redirects /kpsp entry to selected child or offers Add Child when empty", async () => {
  globalThis.fetch = Object.assign(async () => Response.json({ data: [] }), {
    preconnect: originalFetch.preconnect,
  });

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(MemoryRouter, null, h(ChildProvider, null, h(KpspEntry))),
    ),
  );

  await waitFor(() =>
    expect(view.getByText("Add Child →").getAttribute("href")).toBe("/children/new"),
  );
});
