import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Text,
} from "@atomscraft/react";
import { COMPOSITION_SCHEMA, DEFAULT_THEME, createIdFactory, instantiate } from "@atomcraft-studio/shared";
import type { Composition, RegistryComponent } from "@atomcraft-studio/shared";
import { NavLink, useNavigate } from "react-router-dom";
import { generateCode } from "@/codegen/generate";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useStudioMode } from "@/hooks/useStudioMode";
import { LevelBadge } from "@/atoms/LevelBadge";
import { CodeViewer } from "@/molecules/CodeViewer";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { InstallLine } from "@/molecules/InstallLine";
import { registry } from "@/registry";
import { useAppDispatch } from "@/store/hooks";

export interface ComponentQuickViewDialogProps {
  component: RegistryComponent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const previewComposition = (component: RegistryComponent, mode: "light" | "dark"): Composition => ({
  schema: COMPOSITION_SCHEMA,
  package: registry.package,
  theme: { ...DEFAULT_THEME, mode },
  root: instantiate(component.example, createIdFactory()),
});

/** Compact component-library view: preview, install, usage, docs and Studio entry point. */
export function ComponentQuickViewDialog({ component, open, onOpenChange }: ComponentQuickViewDialogProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const mode = useStudioMode();
  const composition = previewComposition(component, mode);
  const usageCode = generateCode(composition, registry, {
    includeProvider: false,
    includeCssImport: false,
    componentName: `${component.name}Example`,
  });

  const addToStudio = () => {
    dispatch(compositionActions.addComponent({ component: component.name }));
    onOpenChange(false);
    navigate("/studio");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <div className="studio-toolbar-row">
            <LevelBadge level={component.level} />
            <Text size="xs" tone="secondary">
              {component.category}
            </Text>
          </div>
          <DialogTitle>{component.name}</DialogTitle>
          <DialogDescription>{component.summary}</DialogDescription>
        </DialogHeader>
        <DialogBody className="studio-component-quick-view">
          <div className="studio-component-quick-view__preview" aria-label={`Live preview of ${component.name}`}>
            {component.codeOnly ? (
              <Text tone="secondary">This component is documented in code and has no live visual preview.</Text>
            ) : (
              <CompositionRenderer composition={composition} />
            )}
          </div>
          <section aria-labelledby={`${component.name}-install-heading`}>
            <Text weight="semibold" id={`${component.name}-install-heading`}>
              Install
            </Text>
            <InstallLine />
          </section>
          <CodeViewer
            code={usageCode}
            filename={`${component.name}Example.tsx`}
            label={`Example code for ${component.name}`}
          />
        </DialogBody>
        <DialogFooter>
          <Button asChild variant="outline" tone="neutral">
            <NavLink to={`/components/${component.name}`} onClick={() => onOpenChange(false)}>
              Open full docs
            </NavLink>
          </Button>
          <Button onClick={addToStudio} disabled={component.codeOnly}>
            Add to Studio
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
