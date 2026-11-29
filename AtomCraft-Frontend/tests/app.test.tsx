import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AtomCraftProvider } from "@atomscraft/react";
import { compositionActions } from "@/features/composition/compositionSlice";
import { authActions } from "@/features/auth/authSlice";
import { themeActions } from "@/features/theme/themeSlice";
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

describe("Studio theme reducer", () => {
  it("persists every site-wide theme axis in one update", () => {
    const store = makeStore();
    store.dispatch(
      themeActions.setPreferences({
        mode: "dark",
        theme: "rose",
        density: "compact",
        shape: "sharp",
        contrast: "more",
      }),
    );

    expect(store.getState().theme).toMatchObject({
      mode: "dark",
      theme: "rose",
      density: "compact",
      shape: "sharp",
      contrast: "more",
    });
  });
});

describe("routing", () => {
  it("exposes the Theme Lab and package resources from the site navigation", () => {
    renderAt("/");
    expect(
      screen.getAllByRole("link", { name: "Theme Lab" }).some((link) => link.getAttribute("href") === "/themes"),
    ).toBe(true);
    expect(
      screen
        .getAllByRole("link")
        .find((link) => link.getAttribute("href") === "https://github.com/NassimFarhat/AtomCraft-UI"),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link")
        .find((link) => link.getAttribute("href") === "https://www.npmjs.com/package/@atomscraft/react"),
    ).toBeInTheDocument();
  });

  it("renders the shared AtomCraft breadcrumb on library pages", async () => {
    renderAt("/themes");
    const breadcrumb = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(breadcrumb).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(breadcrumb).getByText("Theme Lab")).toHaveAttribute("aria-current", "page");
  });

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
    await user.click(await screen.findByRole("combobox", { name: "variant" }));
    await user.click(await screen.findByRole("option", { name: /^soft$/ }));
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

describe("product libraries", () => {
  it("opens a component quick view from the catalogue card", async () => {
    const user = userEvent.setup();
    renderAt("/explorer");
    const componentHeading = await screen.findByRole("heading", { name: "Button", level: 3 });
    const componentLink = within(componentHeading).getByRole("link");
    await user.hover(componentLink);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Open Button documentation");
    await user.unhover(componentLink);
    await user.click(await screen.findByRole("heading", { name: "Button", level: 3 }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Button", level: 2 })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add to Studio" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open full docs" })).toHaveAttribute("href", "/components/Button");
  });

  it("filters templates and opens only validated, real compositions", async () => {
    const user = userEvent.setup();
    renderAt("/templates");
    expect(
      await screen.findByRole("heading", { name: /start with a complete atomcraft interface/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Open in Studio" })).toHaveLength(8);
    await user.click(screen.getByRole("combobox", { name: "Category" }));
    await user.click(await screen.findByRole("option", { name: /^Forms$/ }));
    expect(screen.getAllByRole("button", { name: "Open in Studio" })).toHaveLength(2);
    expect(screen.getByText("2 templates")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "Colour" }));
    await user.click(await screen.findByRole("option", { name: /^rose$/ }));
    expect(document.querySelectorAll('[data-ac-theme="rose"]')).not.toHaveLength(0);
  });

  it("loads a theme from the URL and keeps preset changes shareable", async () => {
    const user = userEvent.setup();
    const view = renderAt("/themes?mode=dark&theme=violet&density=compact&shape=sharp&contrast=more");
    expect(await screen.findByRole("heading", { name: /tune the whole system/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "violet" })).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("radio", { name: "rose" }));
    await waitFor(() => expect(view.router.state.location.search).toContain("theme=rose"));
    expect((screen.getByLabelText("AtomCraft provider configuration") as HTMLTextAreaElement).value).toContain(
      'theme="rose"',
    );
  });
});

describe("responsive Studio workspace", () => {
  it("starts on Canvas, returns to it after adding, and opens the inspector after selection", async () => {
    const user = userEvent.setup();
    renderAt("/studio");
    await screen.findByRole("toolbar", { name: "Composition" });

    const workspace = document.querySelector(".studio-app");
    const panelSwitch = screen.getByRole("radiogroup", { name: "Workspace panel" });
    expect(workspace).toHaveAttribute("data-mobile-panel", "canvas");
    expect(within(panelSwitch).getByRole("radio", { name: "Canvas" })).toHaveAttribute("aria-checked", "true");

    await user.click(within(panelSwitch).getByRole("radio", { name: "Library" }));
    await user.click(await screen.findByRole("button", { name: "Add Button" }));
    expect(workspace).toHaveAttribute("data-mobile-panel", "canvas");
    expect(screen.getByText("Button", { selector: ".studio-selectionbar .ac-text" })).toBeInTheDocument();

    const renderedNode = document.querySelector<HTMLElement>(".studio-canvas__frame [data-node-id]");
    expect(renderedNode).not.toBeNull();
    await user.click(renderedNode as HTMLElement);
    expect(workspace).toHaveAttribute("data-mobile-panel", "inspector");
  });

  it("opens the requested panel when a skip link is activated", async () => {
    const user = userEvent.setup();
    const view = renderAt("/studio");
    await screen.findByRole("toolbar", { name: "Composition" });
    await user.click(screen.getByRole("link", { name: "Skip to the properties" }));
    expect(document.querySelector(".studio-app")).toHaveAttribute("data-mobile-panel", "inspector");
    view.unmount();
    history.replaceState(null, "", "/");
  });
});

describe("keyboard access to Studio controls", () => {
  it("keeps search named when its visible label is collapsed on small screens", async () => {
    renderAt("/");
    expect(await screen.findByRole("button", { name: "Search components Ctrl K" })).toBeInTheDocument();
  });

  it("exposes the props table as a labeled keyboard-accessible region", async () => {
    renderAt("/components/Button");
    const tableRegion = await screen.findByRole("region", { name: "Properties for Button" });
    expect(tableRegion).toHaveAttribute("tabindex", "0");
  });
});
describe("accessibility (axe)", () => {
  it.each([
    "/",
    "/explorer",
    "/components/Button",
    "/templates",
    "/themes",
    "/studio",
    "/pricing",
    "/login",
    "/register",
    "/nope",
  ])("%s has no axe violations", async (path) => {
    const { container } = renderAt(path);
    await screen.findAllByRole("banner");
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(await violations(container)).toEqual([]);
  });
});
