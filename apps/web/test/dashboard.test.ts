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
const { render, cleanup, waitFor, fireEvent, within } = await import("@testing-library/react");
const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
const { MemoryRouter } = await import("react-router");
const { AppShell } = await import("../src/components/layout/AppShell");
const { ChildProvider } = await import("../src/components/layout/ChildContext");
const { ChildSelector } = await import("../src/components/ui/ChildSelector");
const { ToastProvider } = await import("../src/components/ui/Toast");
const { default: Entry } = await import("../src/routes/_auth/vaccinations-entry");
const original = globalThis.fetch;
afterEach(() => {
  cleanup();
  globalThis.fetch = original;
});
function setup(children: unknown[], element: ReturnType<typeof h>) {
  globalThis.fetch = Object.assign(async () => Response.json({ data: children }), {
    preconnect: original.preconnect,
  });
  return render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(MemoryRouter, null, h(ChildProvider, null, element)),
    ),
  );
}
it("selects another child and retains the selection", async () => {
  const view = setup(
    [
      { id: "a", name: "A", dateOfBirth: "2024-01-01" },
      { id: "b", name: "B", dateOfBirth: "2025-01-01" },
    ],
    h(ChildSelector),
  );
  await waitFor(() =>
    expect(view.getByLabelText("Selected child").querySelectorAll("option").length).toBe(2),
  );
  const select = view.getByLabelText("Selected child") as HTMLSelectElement;
  fireEvent.change(select, { target: { value: "b" } });
  expect(select.value).toBe("b");
});
it("opens Switch Child bottom sheet on header variant and switches child", async () => {
  let changedTo = "";
  const view = setup(
    [
      { id: "a", name: "Aisyah", dateOfBirth: "2024-01-01" },
      { id: "b", name: "Bima", dateOfBirth: "2025-01-01" },
    ],
    h(
      "header",
      null,
      h(ChildSelector, {
        variant: "header",
        onChange: (id: string) => {
          changedTo = id;
        },
      }),
    ),
  );
  const trigger = await view.findByRole("button", { name: "Selected child" });
  expect(trigger.textContent).toContain("Aisyah");

  fireEvent.click(trigger);
  const dialog = view.getByRole("dialog", { name: "Switch Child" });
  expect(dialog).toBeTruthy();
  expect(dialog.closest("header")).toBeNull();
  expect(within(dialog).getByRole("link", { name: "Manage" }).getAttribute("href")).toBe(
    "/children",
  );

  fireEvent.click(within(dialog).getByRole("button", { name: /Bima/ }));
  expect(changedTo).toBe("b");
  expect(view.queryByRole("dialog")).toBeNull();
  expect(view.getByRole("button", { name: "Selected child" }).textContent).toContain("Bima");
});
it("renders responsive LanguageToggle wrappers in AppShell and omits Language/Sign Out from More sheet", async () => {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/api/v1/ai-access/me")) {
        return Response.json({ data: { isSuperAdmin: false, features: [] } });
      }
      return Response.json({ data: [{ id: "a", name: "Aisyah", dateOfBirth: "2024-01-01" }] });
    },
    { preconnect: original.preconnect },
  );

  const view = render(
    h(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      h(
        MemoryRouter,
        { initialEntries: ["/dashboard"] },
        h(ToastProvider, null, h(AppShell, null, h("div", null, "Page"))),
      ),
    ),
  );

  const header = view.container.querySelector("header");
  expect(header).toBeTruthy();
  const toggles = within(header!).getAllByRole("group", { name: "Language" });
  expect(toggles.length).toBe(2);
  expect(toggles[0]!.parentElement?.className).toContain("lg:hidden");
  expect(toggles[1]!.parentElement?.className).toContain("hidden");
  expect(toggles[1]!.parentElement?.className).toContain("lg:block");
  for (const toggle of toggles) {
    const tokens = toggle.className.split(/\s+/);
    expect(!(tokens.includes("hidden") && tokens.includes("inline-flex"))).toBe(true);
  }

  fireEvent.click(view.getByRole("button", { name: "Open menu" }));
  const dialog = view.getByRole("dialog", { name: "More Features" });
  expect(within(dialog).queryByRole("group", { name: "Language" })).toBeNull();
  expect(within(dialog).queryByRole("button", { name: /Sign Out/i })).toBeNull();
});
it("offers add child when vaccinations has no child", async () => {
  const view = setup([], h(Entry));
  await waitFor(() =>
    expect(view.getByText("Add Child →").getAttribute("href")).toBe("/children/new"),
  );
});
