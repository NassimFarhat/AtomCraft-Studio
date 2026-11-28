import { Field, SearchField, Select } from "@atomscraft/react";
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
        <Select
          value={filter.level}
          onChange={(event) => onChange({ ...filter, level: event.target.value as AtomicLevel | "all" })}
        >
          <option value="all">All levels</option>
          {LEVEL_ORDER.filter((level) => level !== "other").map((level) => (
            <option key={level} value={level}>
              {LEVEL_LABELS[level]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Category">
        <Select value={filter.category} onChange={(event) => onChange({ ...filter, category: event.target.value })}>
          <option value="all">All categories</option>
          {categories().map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
      </Field>
    </form>
  );
}
