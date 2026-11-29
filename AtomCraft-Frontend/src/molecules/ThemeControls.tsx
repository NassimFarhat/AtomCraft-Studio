import { Field, SegmentedControl, SelectMenu } from "@atomscraft/react";
import { CONTRASTS, DENSITIES, SHAPES, THEME_MODES, THEME_NAMES } from "@atomcraft-studio/shared";
import type { CompositionTheme } from "@atomcraft-studio/shared";

export interface ThemeControlsProps {
  theme: CompositionTheme;
  onChange: (change: Partial<CompositionTheme>) => void;
}

const AXES = [
  { key: "theme", label: "Colour", values: THEME_NAMES },
  { key: "density", label: "Density", values: DENSITIES },
  { key: "shape", label: "Shape", values: SHAPES },
  { key: "contrast", label: "Contrast", values: CONTRASTS },
] as const;

/** The library's theme axes. They become the `data-ac-*` attributes of the preview root. */
export function ThemeControls({ theme, onChange }: ThemeControlsProps) {
  return (
    <div className="studio-controls" role="group" aria-label="Theme">
      <Field label="Mode">
        <SegmentedControl
          label="Mode"
          options={THEME_MODES.map((value) => ({ value, label: value }))}
          value={theme.mode}
          onValueChange={(mode) => onChange({ mode: mode as CompositionTheme["mode"] })}
        />
      </Field>
      {AXES.map((axis) => (
        <Field key={axis.key} label={axis.label}>
          <SelectMenu
            value={theme[axis.key]}
            options={axis.values.map((value) => ({ value, label: value }))}
            onValueChange={(value) => value !== null && onChange({ [axis.key]: value })}
          />
        </Field>
      ))}
    </div>
  );
}
