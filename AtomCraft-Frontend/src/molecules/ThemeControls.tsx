import { Field, SegmentedControl, Select } from "@atomscraft/react";
import { CONTRASTS, DENSITIES, SHAPES, THEME_MODES, THEME_NAMES } from "@atomcraft-studio/shared";
import type { CompositionTheme } from "@atomcraft-studio/shared";

export interface ThemeControlsProps {
  theme: CompositionTheme;
  onChange: (change: Partial<CompositionTheme>) => void;
}

const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/**
 * The five theme axes of the library. They drive the `data-ac-*` attributes on
 * the preview root through AtomCraftProvider.
 */
export function ThemeControls({ theme, onChange }: ThemeControlsProps) {
  return (
    <div className="studio-controls" role="group" aria-label="Preview theme">
      <Field label="Mode">
        <SegmentedControl
          label="Mode"
          options={toOptions(THEME_MODES)}
          value={theme.mode}
          onValueChange={(mode) => onChange({ mode: mode as CompositionTheme["mode"] })}
        />
      </Field>
      <Field label="Theme">
        <Select
          value={theme.theme}
          onChange={(event) => onChange({ theme: event.target.value as CompositionTheme["theme"] })}
        >
          {THEME_NAMES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Density">
        <SegmentedControl
          label="Density"
          options={toOptions(DENSITIES)}
          value={theme.density}
          onValueChange={(density) => onChange({ density: density as CompositionTheme["density"] })}
        />
      </Field>
      <Field label="Shape">
        <SegmentedControl
          label="Shape"
          options={toOptions(SHAPES)}
          value={theme.shape}
          onValueChange={(shape) => onChange({ shape: shape as CompositionTheme["shape"] })}
        />
      </Field>
      <Field label="Contrast">
        <SegmentedControl
          label="Contrast"
          options={toOptions(CONTRASTS)}
          value={theme.contrast}
          onValueChange={(contrast) => onChange({ contrast: contrast as CompositionTheme["contrast"] })}
        />
      </Field>
    </div>
  );
}
