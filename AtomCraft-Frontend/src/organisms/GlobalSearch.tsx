import { useMemo } from "react";
import { Button, CommandPalette, IconSearch, Kbd } from "@atomscraft/react";
import { useNavigate } from "react-router-dom";
import { uiActions } from "@/features/ui/uiSlice";
import { catalogueComponents } from "@/registry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const PAGES = [
  { id: "page-home", label: "Home", to: "/" },
  { id: "page-components", label: "All components", to: "/explorer" },
  { id: "page-templates", label: "Templates", to: "/templates" },
  { id: "page-themes", label: "Theme Lab", to: "/themes" },
  { id: "page-studio", label: "Studio", to: "/studio" },
  { id: "page-pricing", label: "Pricing", to: "/pricing" },
  { id: "page-projects", label: "My projects", to: "/projects" },
];

/** The header button. It can appear twice (desktop bar and mobile drawer); the palette exists once. */
export function SearchTrigger() {
  const dispatch = useAppDispatch();
  return (
    <Button
      variant="outline"
      tone="neutral"
      size="sm"
      className="studio-search-trigger"
      aria-label="Search components Ctrl K"
      onClick={() => dispatch(uiActions.setSearchOpen(true))}
    >
      <IconSearch /> <span className="studio-search-trigger__text">Search components</span>{" "}
      <Kbd aria-hidden="true">Ctrl K</Kbd>
    </Button>
  );
}

/** Site-wide search in the library's CommandPalette: Ctrl+K (or ⌘K) from anywhere. Mounted once. */
export function GlobalSearch() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.searchOpen);

  const commands = useMemo(
    () => [
      ...PAGES.map((page) => ({ id: page.id, label: page.label, group: "Pages", onSelect: () => navigate(page.to) })),
      ...catalogueComponents().map((component) => ({
        id: `component-${component.name}`,
        label: component.name,
        group: "Components",
        keywords: [component.level, component.category, ...(component.parts ?? [])],
        onSelect: () => navigate(`/components/${component.name}`),
      })),
    ],
    [navigate],
  );

  return (
    <CommandPalette
      label="Search AtomCraft Studio"
      placeholder="Search components and pages"
      commands={commands}
      open={open}
      onOpenChange={(next) => dispatch(uiActions.setSearchOpen(next))}
    />
  );
}
