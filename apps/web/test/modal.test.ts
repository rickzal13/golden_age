import { afterEach, expect, it } from "bun:test";
import { Window } from "happy-dom";
const window = new Window({ url: "http://localhost:5173" });
Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement });
const { createElement: h } = await import("react");
const { render, cleanup, fireEvent } = await import("@testing-library/react");
const { Modal } = await import("../src/components/ui/Modal");
afterEach(cleanup);
it("opens an accessible dialog and closes with Escape", () => {
  let closed = false;
  const view = render(
    h(Modal, {
      title: "Record vaccine",
      onClose: () => {
        closed = true;
      },
      children: h("input", { "aria-label": "Date" }),
    }),
  );
  const dialog = view.getByRole("dialog", { name: "Record vaccine" });
  expect((dialog as HTMLDialogElement).open).toBe(true);
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(closed).toBe(true);
});
it("prevents dismissal and input while saving", () => {
  let closed = false;
  const view = render(
    h(Modal, {
      title: "Saving",
      busy: true,
      onClose: () => {
        closed = true;
      },
      children: h("input", { "aria-label": "Date" }),
    }),
  );
  fireEvent.keyDown(view.getByRole("dialog"), { key: "Escape" });
  expect(closed).toBe(false);
  expect((view.getByLabelText("Close dialog") as HTMLButtonElement).disabled).toBe(true);
  expect(view.container.querySelector("fieldset")?.disabled).toBe(true);
});
it("restores scroll and focus on unmount", () => {
  const trigger = document.createElement("button");
  document.body.append(trigger);
  trigger.focus();
  const before = document.body.style.overflow;
  const view = render(h(Modal, { title: "Example", onClose: () => {}, children: "Form" }));
  expect(document.body.style.overflow).toBe("hidden");
  view.unmount();
  expect(document.body.style.overflow).toBe(before);
  expect(document.activeElement).toBe(trigger);
  trigger.remove();
});
