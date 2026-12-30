import { afterEach, describe, expect, it } from "bun:test";
import { Window } from "happy-dom";

const window = new Window({ url: "http://localhost:5173" });
Object.assign(globalThis, {
  window,
  document: window.document,
  localStorage: window.localStorage,
  HTMLElement: window.HTMLElement,
});

const { createElement: h } = await import("react");
const { render, cleanup, fireEvent } = await import("@testing-library/react");
const {
  Badge,
  Button,
  EmptyState,
  Input,
  LanguageToggle,
  ProgressBar,
  ToastProvider,
  useToast,
} = await import("../src/components/ui");
const { i18next, LANGUAGE_STORAGE_KEY, setAppLanguage } = await import("../src/lib/i18n");

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  setAppLanguage("en");
});

describe("Phase 1 UI foundation", () => {
  it("renders Button variants and disables when loading", () => {
    const view = render(h(Button, { variant: "danger", loading: true }, "Delete"));
    const button = view.getByRole("button", { name: "Delete" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.className).toContain("bg-rose-600");
  });

  it("renders Input error state with accessible alert", () => {
    const view = render(h(Input, { label: "Weight", id: "weight", error: "Required" }));
    const input = view.getByLabelText("Weight") as HTMLInputElement;
    const alert = view.getByRole("alert");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(alert.textContent).toBe("Required");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
  });

  it("clamps ProgressBar values between 0 and 100", () => {
    const view = render(h(ProgressBar, { value: 140, label: "Growth" }));
    const bar = view.getByLabelText("Growth") as HTMLProgressElement;
    expect(bar.value).toBe(100);
  });

  it("renders Badge and EmptyState", () => {
    const view = render(
      h(EmptyState, {
        title: "No records",
        description: "Add your first entry",
        action: h(Badge, { variant: "teal", children: "New" }),
      }),
    );
    expect(view.getByText("No records")).toBeTruthy();
    expect(view.getByText("New")).toBeTruthy();
  });

  it("shows and dismisses toast notifications", () => {
    function Trigger() {
      const { showToast } = useToast();
      return h(
        Button,
        {
          onClick: () => showToast("Saved successfully", "success", 0),
        },
        "Notify",
      );
    }

    const view = render(h(ToastProvider, null, h(Trigger)));
    fireEvent.click(view.getByRole("button", { name: "Notify" }));
    expect(view.getByRole("status").textContent).toContain("Saved successfully");

    fireEvent.click(view.getByLabelText("Dismiss notification"));
    expect(view.queryByRole("status")).toBeNull();
  });

  it("switches language and persists selection in localStorage", () => {
    const view = render(h(LanguageToggle));
    fireEvent.click(view.getByRole("button", { name: "id" }));
    expect(i18next.language).toBe("id");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("id");
    expect(document.documentElement.lang).toBe("id");
  });

  it("renders compact LanguageToggle without Globe icon and switches language", () => {
    const view = render(h(LanguageToggle, { compact: true }));
    expect(view.container.querySelector("svg")).toBeNull();
    const idButton = view.getByRole("button", { name: "id" });
    fireEvent.click(idButton);
    expect(i18next.language).toBe("id");
    expect(idButton.className).toContain("bg-teal-600");
  });

  it("omits bare inline-flex when hidden class is passed to LanguageToggle", () => {
    const view = render(h(LanguageToggle, { className: "hidden lg:inline-flex" }));
    const group = view.getByRole("group", { name: "Language" });
    const tokens = group.className.split(/\s+/);
    expect(tokens).toContain("hidden");
    expect(tokens).toContain("lg:inline-flex");
    expect(tokens).not.toContain("inline-flex");
  });
});
