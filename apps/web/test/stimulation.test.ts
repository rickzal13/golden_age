import { afterEach, expect, it } from "bun:test";
import { Window } from "happy-dom";

const window = new Window({ url: "http://localhost:5173" });
Object.assign(globalThis, {
  window,
  document: window.document,
  localStorage: window.localStorage,
  navigator: window.navigator,
  HTMLElement: window.HTMLElement,
  HTMLDialogElement: window.HTMLDialogElement,
});

// Polyfill showModal/close for happy-dom <dialog>
if (typeof window.HTMLDialogElement !== "undefined") {
  window.HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  window.HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
}

const { createElement: h } = await import("react");
const { render, cleanup, fireEvent, waitFor } = await import("@testing-library/react");
const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
const { MemoryRouter, Route, Routes } = await import("react-router");
const { ToastProvider } = await import("../src/components/ui/Toast");
const { setAppLanguage } = await import("../src/lib/i18n");
const { STIMULATION_CATALOG, STIMULATION_CHECKIN_QUESTIONS } = await import("@golden-age/shared");
const { default: StimulationPage } = await import("../src/routes/_auth/children/stimulation");

const originalFetch = globalThis.fetch;

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
  setAppLanguage("en");
});

const mockOverview = {
  childAgeMonths: 24,
  ageRange: "18-24",
  todayDate: "2026-12-31",
  prioritySkills: ["patience", "focus", "emotion_regulation"],
  hasBiologicalFlag: true,
  hasOverstimulationFlag: true,
  latestCheckin: null,
  availableQuestions: STIMULATION_CHECKIN_QUESTIONS.slice(0, 4),
  dailyMissions: STIMULATION_CATALOG.slice(3, 6),
  summary: {
    todayCompletedCodes: [],
    todayCompletedCount: 0,
    dailyTargetCount: 3,
    sessionsLast7Days: 2,
    totalMinutesLast7Days: 15,
    streakDays: 2,
    averagePatienceRating: 2.5,
    skillCountsLast7Days: {
      serve_return: 0,
      co_regulation: 0,
      patience: 1,
      turn_taking: 0,
      focus: 1,
      emotion_regulation: 0,
      independence: 0,
      sensory: 0,
      transition: 0,
      communication: 0,
    },
  },
};

it("renders 3 primary cards, co-regulation script, flags, and opens Check-In modal", async () => {
  globalThis.fetch = Object.assign(async () => Response.json({ data: mockOverview }), {
    preconnect: originalFetch.preconnect,
  });

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(
        ToastProvider,
        null,
        h(
          MemoryRouter,
          { initialEntries: ["/children/child-1/stimulation"] },
          h(
            Routes,
            null,
            h(Route, {
              path: "/children/:childId/stimulation",
              element: h(StimulationPage),
            }),
          ),
        ),
      ),
    ),
  );

  await waitFor(() => expect(view.getByText("Daily Stimulation")).toBeTruthy());
  expect(view.getByText("Today's Focus")).toBeTruthy();
  expect(view.getByText("3 Daily Stimulation Missions")).toBeTruthy();
  expect(view.getByText("7-Day Balance")).toBeTruthy();
  expect(view.getAllByText(/Co-Regulation Script:/).length).toBe(3);

  fireEvent.click(view.getByRole("button", { name: /Quick Check-In/i }));
  expect(view.getByRole("dialog")).toBeTruthy();
  expect(view.getByText("Quick Stimulation Check-In")).toBeTruthy();
});
