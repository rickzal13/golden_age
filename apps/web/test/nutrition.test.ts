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
const { default: NutritionPage } = await import("../src/routes/_auth/children/nutrition");
const { default: NutritionEntry } = await import("../src/routes/_auth/nutrition-entry");

const originalFetch = globalThis.fetch;

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
});

it("renders daily nutrition summary, feeding logs, and food reactions tab", async () => {
  const mockOverview = {
    childAgeMonths: 8,
    selectedDate: "2026-12-06",
    guidance: {
      ageLabel: "6–8 Bulan",
      recommendedTexture: "Lumat & saring (puree kental)",
      frequency: "2–3x makan utama + 1–2x selingan",
      portionGuide: "Mulai 2–3 sdm bertahap hingga ½ mangkok (125 ml)",
      clinicalNote: "Kenalkan protein hewani dan lemak tambahan.",
    },
    dailySummary: {
      totalLogs: 1,
      breastfeedingSessions: 0,
      breastfeedingMinutes: 0,
      milkVolumeMl: 0,
      solidMealsCount: 1,
      foodGroupsCovered: ["carbohydrate", "animal_protein"],
      reactionCount: 1,
    },
    logs: [
      {
        id: "n1",
        logDate: "2026-12-06",
        loggedAt: "09:00",
        feedingType: "solid",
        mealSlot: "breakfast",
        foodName: "Bubur daging sapi wortel",
        texture: "puree",
        portion: "finished",
        foodGroups: ["carbohydrate", "animal_protein"],
        volumeMl: null,
        durationMinutes: null,
        breastSide: null,
        hasReaction: true,
        reactionNotes: "Ruam ringan",
        notes: null,
        createdAt: "2026-12-06T02:00:00Z",
      },
    ],
    recentReactions: [
      {
        id: "n1",
        logDate: "2026-12-06",
        loggedAt: "09:00",
        feedingType: "solid",
        mealSlot: "breakfast",
        foodName: "Bubur daging sapi wortel",
        texture: "puree",
        portion: "finished",
        foodGroups: ["carbohydrate", "animal_protein"],
        volumeMl: null,
        durationMinutes: null,
        breastSide: null,
        hasReaction: true,
        reactionNotes: "Ruam ringan",
        notes: null,
        createdAt: "2026-12-06T02:00:00Z",
      },
    ],
  };

  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.includes("/nutrition")) {
        return Response.json({ data: mockOverview });
      }
      if (url.endsWith("/children/c1")) {
        return Response.json({ data: { name: "Budi", dateOfBirth: "2026-04-01" } });
      }
      return Response.json({ data: [{ id: "c1", name: "Budi", dateOfBirth: "2026-04-01" }] });
    },
    { preconnect: originalFetch.preconnect },
  );

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(
        MemoryRouter,
        { initialEntries: ["/children/c1/nutrition"] },
        h(
          ChildProvider,
          null,
          h(
            Routes,
            null,
            h(Route, { path: "/children/:childId/nutrition", element: h(NutritionPage) }),
          ),
        ),
      ),
    ),
  );

  await waitFor(() => expect(view.getByText("Bubur daging sapi wortel")).toBeTruthy());
  expect(view.getByText("2/5")).toBeTruthy();

  fireEvent.click(view.getByText(/Reaksi Makanan \(1\)/));
  expect(view.getByText("Ruam ringan")).toBeTruthy();
});

it("offers Add Child on /nutrition entry when no child exists", async () => {
  globalThis.fetch = Object.assign(async () => Response.json({ data: [] }), {
    preconnect: originalFetch.preconnect,
  });

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(MemoryRouter, null, h(ChildProvider, null, h(NutritionEntry))),
    ),
  );

  await waitFor(() =>
    expect(view.getByText("Add Child →").getAttribute("href")).toBe("/children/new"),
  );
});
