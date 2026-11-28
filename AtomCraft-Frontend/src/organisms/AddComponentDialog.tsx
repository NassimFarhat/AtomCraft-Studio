import { useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Field,
  SearchField,
  Text,
} from "@atomscraft/react";
import { findNode } from "@atomcraft-studio/shared";
import { compositionActions } from "@/features/composition/compositionSlice";
import { useRovingTabindex } from "@/hooks/useRovingTabindex";
import { paletteComponents } from "@/registry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export interface AddComponentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** "Add component": a searchable list for step-by-step composition without dragging. */
export function AddComponentDialog({ open, onOpenChange }: AddComponentDialogProps) {
  const dispatch = useAppDispatch();
  const root = useAppSelector((state) => state.composition.present.root);
  const selectedId = useAppSelector((state) => state.composition.selectedId);
  const [query, setQuery] = useState("");
  const all = useMemo(() => paletteComponents(), []);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? all.filter((c) => `${c.name} ${c.category} ${c.summary}`.toLowerCase().includes(q)) : all).slice(0, 60);
  }, [all, query]);
  const roving = useRovingTabindex({ count: results.length });
  const target = (selectedId ? findNode(root, selectedId) : undefined) ?? root;

  const add = (name: string) => {
    dispatch(compositionActions.addComponent({ component: name }));
    onOpenChange(false);
    setQuery("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Add a component</DialogTitle>
          <DialogDescription>
            It is added inside {target.component}, or inside the nearest parent that accepts it.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Field label="Search components">
            <SearchField value={query} onValueChange={setQuery} autoFocus />
          </Field>
          {results.length === 0 ? (
            <EmptyState title="No component found" description="Try another word." />
          ) : (
            <ul className="studio-plain-list" aria-label="Matching components" onKeyDown={roving.onKeyDown}>
              {results.map((component, index) => (
                <li key={component.name}>
                  <Button
                    variant="ghost"
                    tone="neutral"
                    block
                    {...roving.itemProps(index)}
                    onClick={() => add(component.name)}
                  >
                    <span>{component.name}</span>
                    <Text size="xs" tone="secondary">
                      {component.category}
                    </Text>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
