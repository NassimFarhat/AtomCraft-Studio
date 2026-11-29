import { Field, SearchField, SelectMenu } from "@atomscraft/react";
import type { AtomicLevel } from "@atomcraft-studio/shared";
import { LEVEL_LABELS, LEVEL_ORDER, categories } from "@/registry";
import type { CatalogueFilter } from "@/registry";

export interface CatalogueFiltersProps {
  filter: CatalogueFilter;
  onChange: (filter: CatalogueFilter) => void;
  /** Id of the element that lists the results, for aria-controls. */
  resultsId: string;
}

/** Search plus level and category filters. Filtering never needs the mouse. */
export function CatalogueFilters({ filter, onChange, resultsId }: CatalogueFiltersProps) {
  return (
    <form
      className="studio-toolbar"
      role="search"
      aria-label="Filter components"
      onSubmit={(event) => event.preventDefault()}
    >
      <Field label="Search components" description="Name, description or category">
        <SearchField
          id="explorer-search"
          value={filter.query}
          aria-controls={resultsId}
          onValueChange={(query) => onChange({ ...filter, query })}
        />
      </Field>
      <Field label="Atomic level">
        <SelectMenu
          value={filter.level}
          options={[
            { value: "all", label: "All levels" },
            ...LEVEL_ORDER.filter((level) => level !== "other").map((level) => ({
              value: level,
              label: LEVEL_LABELS[level],
            })),
          ]}
          onValueChange={(value) => onChange({ ...filter, level: (value ?? "all") as AtomicLevel | "all" })}
        />
      </Field>
      <Field label="Category">
        <SelectMenu
          value={filter.category}
          options={[
            { value: "all", label: "All categories" },
            ...categories().map((category) => ({ value: category, label: category })),
          ]}
          onValueChange={(value) => onChange({ ...filter, category: value ?? "all" })}
        />
      </Field>
    </form>
  );
}
