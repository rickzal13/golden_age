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
const { default: MedicalPage } = await import("../src/routes/_auth/children/medical");
const { default: MedicalEntry } = await import("../src/routes/_auth/medical-entry");

const originalFetch = globalThis.fetch;

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
});

it("renders active allergies, follow-up alert, and category filtering on MedicalPage", async () => {
  const mockOverview = {
    childAgeMonths: 14,
    summary: {
      totalRecords: 2,
      activeAllergiesCount: 1,
      visitsCount: 1,
      upcomingFollowUp: {
        recordId: "m2",
        title: "Kontrol Tumbuh Kembang",
        followUpDate: "2026-12-25",
        facilityName: "RSIA Harapan",
      },
    },
    activeAllergies: [
      {
        id: "m1",
        recordType: "allergy",
        title: "Alergi Kacang",
        recordDate: "2026-11-10",
        endDate: null,
        severity: "severe",
        allergyStatus: "active",
        symptoms: "Bengkak bibir ringan",
        diagnosis: null,
        treatment: "Hindari produk kacang",
        doctorName: null,
        facilityName: null,
        followUpDate: null,
        notes: null,
        createdAt: "2026-11-10T00:00:00Z",
      },
    ],
    records: [
      {
        id: "m2",
        recordType: "doctor_visit",
        title: "Kontrol Tumbuh Kembang",
        recordDate: "2026-12-05",
        endDate: null,
        severity: "mild",
        allergyStatus: null,
        symptoms: "Pemeriksaan rutin",
        diagnosis: "Sehat",
        treatment: "Vitamin D",
        doctorName: "dr. Ratna, Sp.A",
        facilityName: "RSIA Harapan",
        followUpDate: "2026-12-25",
        notes: null,
        createdAt: "2026-12-05T00:00:00Z",
      },
      {
        id: "m1",
        recordType: "allergy",
        title: "Alergi Kacang",
        recordDate: "2026-11-10",
        endDate: null,
        severity: "severe",
        allergyStatus: "active",
        symptoms: "Bengkak bibir ringan",
        diagnosis: null,
        treatment: "Hindari produk kacang",
        doctorName: null,
        facilityName: null,
        followUpDate: null,
        notes: null,
        createdAt: "2026-11-10T00:00:00Z",
      },
    ],
  };

  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.endsWith("/medical")) {
        return Response.json({ data: mockOverview });
      }
      if (url.endsWith("/children/c1")) {
        return Response.json({ data: { name: "Budi", dateOfBirth: "2025-10-01" } });
      }
      return Response.json({ data: [{ id: "c1", name: "Budi", dateOfBirth: "2025-10-01" }] });
    },
    { preconnect: originalFetch.preconnect },
  );

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(
        MemoryRouter,
        { initialEntries: ["/children/c1/medical"] },
        h(
          ChildProvider,
          null,
          h(
            Routes,
            null,
            h(Route, { path: "/children/:childId/medical", element: h(MedicalPage) }),
          ),
        ),
      ),
    ),
  );

  await waitFor(() => expect(view.getByText(/Alergi Medis Aktif Tercatat/)).toBeTruthy());
  expect(view.getByText(/Jadwal Kontrol Terdekat:/)).toBeTruthy();

  const filterBtn = view.getAllByText("Kunjungan Dokter")[1];
  expect(filterBtn).toBeDefined();
  if (filterBtn) fireEvent.click(filterBtn);
  expect(view.getByText("Garis Waktu Riwayat (1)")).toBeTruthy();
});

it("offers Add Child on /medical entry when no child exists", async () => {
  globalThis.fetch = Object.assign(async () => Response.json({ data: [] }), {
    preconnect: originalFetch.preconnect,
  });

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(MemoryRouter, null, h(ChildProvider, null, h(MedicalEntry))),
    ),
  );

  await waitFor(() =>
    expect(view.getByText("Add Child →").getAttribute("href")).toBe("/children/new"),
  );
});
