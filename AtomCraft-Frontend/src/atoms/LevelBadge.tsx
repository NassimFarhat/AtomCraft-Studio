import { Badge } from "@atomscraft/react";
import type { AtomicLevel } from "@atomcraft-studio/shared";

const LABEL: Record<AtomicLevel, string> = {
  atom: "Atom",
  molecule: "Molecule",
  organism: "Organism",
  layout: "Layout",
  template: "Template",
  other: "Utility",
};

const TONE = {
  atom: "info",
  molecule: "success",
  organism: "warning",
  layout: "primary",
  template: "danger",
  other: "neutral",
} as const;

export interface LevelBadgeProps {
  level: AtomicLevel;
}

export function LevelBadge({ level }: LevelBadgeProps) {
  return (
    <Badge tone={TONE[level]} variant="soft" size="sm">
      {LABEL[level]}
    </Badge>
  );
}
