import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AtomCraftProvider } from "@atomscraft/react";
import { compositionActions } from "@/features/composition/compositionSlice";
import { authActions } from "@/features/auth/authSlice";
import { routes } from "@/router";
import { makeStore } from "@/store/makeStore";
import { findNode, validateComposition } from "@atomcraft-studio/shared";
import { registry } from "@/registry";

const renderAt = (path: string, store = makeStore()) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(
    <Provider store={store}>
      <AtomCraftProvider mode="light">
        <RouterProvider router={router} />
      </AtomCraftProvider>
    </Provider>,
  );
  return { store, router, ...view };
};

async function violations(container: HTMLElement): Promise<string[]> {
  const result = await axe.run(container, {
    // jsdom has no layout engine or real colours: these rules need a browser.
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return result.violations.map(
    (v) =>
      `${v.id}: ${v.nodes
        .map((n) => n.target.join(" "))
        .slice(0, 3)
        .join(", ")}`,
  );
}

describe("composition reducer", () => {
  it("adds, nests, undoes and redoes, and always stays valid", () => {
    const store = makeStore();
    const dispatch = store.dispatch;
    dispatch(compositionActions.addComponent({ component: "Button" }));
    dispatch(compositionActions.addComponent({ component: "Text" }));
    let { present } = store.getState().composition;
    expect(present.root.children).toHaveLength(2); // a leaf is never nested into another leaf: siblings
    expect(validateComposition(present, registry).ok).toBe(true);
    dispatch(compositionActions.moveSelected({ direction: "up" }));
    expect(store.getState().composition.present.root.children?.[0]).toMatchObject({ component: "Text" });
    dispatch(compositionActions.undo());
    dispatch(compositionActions.undo());
    expect(store.getState().composition.present.root.children).toHaveLength(1);
    dispatch(compositionActions.redo());
    present = store.getState().composition.present;
    expect(present.root.children).toHaveLength(2);
  });

  it("refuses parts outside their parent and removes the selection", () => {
    const store = makeStore();
    store.dispatch(compositionActions.addComponent({ component: "TabsTrigger" }));
    expect(store.getState().composition.present.root.children).toBeUndefined();
    store.dispatch(compositionActions.addComponent({ component: "Tabs" }));
    const root = store.getState().composition.present.root;
    expect(findNode(root, store.getState().composition.selectedId ?? "")?.component).toBe("Tabs");
    store.dispatch(compositionActions.removeSelected(undefined));
    expect(store.getState().composition.present.root.children).toBeUndefined();
  });
});

describe("routing", () => {
  it("redirects guests away from protected routes and shows 404 for unknown paths", async () => {
    const guest = renderAt("/projects", makeStore({ auth: { ...makeStore().getState().auth, restored: true } }));
    await waitFor(() => expect(guest.router.state.location.pathname).toBe("/login"));
    guest.unmount();
    renderAt("/nope");
    expect(await screen.findByText(/404/)).toBeInTheDocument();
  });

  it("lets a signed-in user reach protected routes", async () => {
    const store = makeStore();
    store.dispatch(authActions.sessionExpired());
    const base = store.getState().auth;
    const signedIn = makeStore({
      auth: {
        ...base,
        restored: true,
        user: { id: "1", email: "a@b.co", displayName: "A", plan: "free", createdAt: "2026-01-01" },
      },
    });
    const view = renderAt("/projects", signedIn);
    expect(await screen.findByRole("heading", { name: /my projects/i })).toBeInTheDocument();
    expect(view.router.state.location.pathname).toBe("/projects");
  });
});

describe("playground", () => {
  it("keeps preview and code in sync when a prop changes, and focuses deep links", async () => {
    const user = userEvent.setup();
    renderAt("/components/Button#component-props-table");
    await waitFor(() => expect(document.activeElement?.id).toBe("component-props-table-heading"));
    await user.selectOptions(await screen.findByRole("combobox", { name: "variant" }), "soft");
    await user.click(screen.getByRole("tab", { name: "Code" }));
    const code = (await screen.findByLabelText(/generated typescript code/i)) as HTMLTextAreaElement;
    expect(code.value).toContain('variant="soft"');
  });

  it("shows an inline error for unparsable code and keeps the preview", async () => {
    const user = userEvent.setup();
    renderAt("/components/Button");
    await user.click(await screen.findByRole("tab", { name: "Code" }));
    const code = (await screen.findByLabelText(/generated typescript code/i)) as HTMLTextAreaElement;
    await user.clear(code);
    await user.type(code, "<<<");
    expect(await screen.findByText(/cannot be read yet/i)).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Preview" }));
    expect(screen.getByRole("region", { name: /live preview of button/i })).toBeInTheDocument();
  });

  it("handles an unknown component gracefully", async () => {
    renderAt("/components/DoesNotExist");
    expect(await screen.findByText(/no component called/i)).toBeInTheDocument();
  });
});
describe("accessibility (axe)", () => {
  it.each(["/", "/explorer", "/components/Button", "/studio", "/pricing", "/login", "/register", "/nope"])(
    "%s has no axe violations",
    async (path) => {
      const { container } = renderAt(path);
      await screen.findAllByRole("banner");
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(await violations(container)).toEqual([]);
    },
  );
});
