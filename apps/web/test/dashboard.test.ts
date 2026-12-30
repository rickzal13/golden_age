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
const { MemoryRouter } = await import("react-router");
const { ChildProvider } = await import("../src/components/layout/ChildContext");
const { ChildSelector } = await import("../src/components/ui/ChildSelector");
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
    h(ChildSelector, {
      variant: "header",
      onChange: (id: string) => {
        changedTo = id;
      },
    }),
  );
  const trigger = await view.findByRole("button", { name: "Selected child" });
  expect(trigger.textContent).toContain("Aisyah");

  fireEvent.click(trigger);
  const dialog = view.getByRole("dialog", { name: "Switch Child" });
  expect(dialog).toBeTruthy();

  fireEvent.click(view.getByRole("button", { name: /Bima/ }));
  expect(changedTo).toBe("b");
  expect(view.queryByRole("dialog")).toBeNull();
  expect(view.getByRole("button", { name: "Selected child" }).textContent).toContain("Bima");
});
it("offers add child when vaccinations has no child", async () => {
  const view = setup([], h(Entry));
  await waitFor(() =>
    expect(view.getByText("Add Child →").getAttribute("href")).toBe("/children/new"),
  );
});
