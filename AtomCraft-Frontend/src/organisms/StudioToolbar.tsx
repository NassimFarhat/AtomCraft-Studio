import { useState } from "react";
import {
  Button,
  ButtonGroup,
  Field,
  IconArrowDown,
  IconArrowUp,
  IconButton,
  IconChevronLeft,
  IconChevronRight,
  IconCommand,
  IconCopy,
  IconPlus,
  IconTrash,
  Input,
  Text,
} from "@atomscraft/react";
import { useNavigate } from "react-router-dom";
import { compositionActions, emptyComposition } from "@/features/composition/compositionSlice";
import { useSaveComposition } from "@/hooks/useSaveComposition";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { AddComponentDialog } from "./AddComponentDialog";
import { ExportMenu } from "./ExportMenu";
import { ShortcutsDialog } from "./ShortcutsDialog";

/** Every action of the studio as a visible button. The keyboard shortcuts are optional extras. */
export function StudioToolbar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { name, present, past, future, selectedId, savedId, dirty } = useAppSelector((state) => state.composition);
  const user = useAppSelector((state) => state.auth.user);
  const { save, saving } = useSaveComposition();
  const [adding, setAdding] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const hasSelection = selectedId !== null && selectedId !== present.root.id;

  const doSave = async () => {
    const saved = await save({ name, composition: present, id: savedId });
    if (saved) {
      dispatch(compositionActions.markSaved({ id: saved.id, name: saved.name }));
      if (!savedId) navigate(`/studio/p/${saved.id}`, { replace: true });
    }
  };

  return (
    <div className="studio-panel" role="toolbar" aria-label="Composition toolbar">
      <div className="studio-toolbar-row">
        <Field label="Name">
          <Input
            value={name}
            maxLength={80}
            onChange={(event) => dispatch(compositionActions.rename(event.target.value))}
          />
        </Field>
        <span className="studio-toolbar-row__spacer studio-toolbar-row">
          <Text size="sm" tone="secondary" role="status">
            {dirty ? "Unsaved changes" : savedId ? "Saved" : "Not saved yet"}
          </Text>
          <Button size="sm" onClick={() => void doSave()} loading={saving}>
            {user ? "Save" : "Sign in to save"}
          </Button>
          <ExportMenu
            composition={present}
            name={name}
            onImport={(composition) =>
              dispatch(
                compositionActions.replaceComposition({
                  composition,
                  message: "Composition imported. Undo is available.",
                }),
              )
            }
            {...(savedId ? { savedLink: `${window.location.origin}/studio/p/${savedId}` } : {})}
          />
        </span>
      </div>
      <div className="studio-toolbar-row">
        <Button size="sm" variant="soft" onClick={() => setAdding(true)}>
          <IconPlus /> Add component
        </Button>
        <ButtonGroup aria-label="History">
          <Button
            size="sm"
            variant="outline"
            disabled={past.length === 0}
            onClick={() => dispatch(compositionActions.undo())}
          >
            Undo
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={future.length === 0}
            onClick={() => dispatch(compositionActions.redo())}
          >
            Redo
          </Button>
        </ButtonGroup>
        <ButtonGroup aria-label="Selected component">
          <IconButton
            label="Duplicate the selected component"
            variant="outline"
            size="sm"
            disabled={!hasSelection}
            onClick={() => dispatch(compositionActions.duplicateSelected(undefined))}
          >
            <IconCopy />
          </IconButton>
          <IconButton
            label="Move up"
            variant="outline"
            size="sm"
            disabled={!hasSelection}
            onClick={() => dispatch(compositionActions.moveSelected({ direction: "up" }))}
          >
            <IconArrowUp />
          </IconButton>
          <IconButton
            label="Move down"
            variant="outline"
            size="sm"
            disabled={!hasSelection}
            onClick={() => dispatch(compositionActions.moveSelected({ direction: "down" }))}
          >
            <IconArrowDown />
          </IconButton>
          <IconButton
            label="Move out of its parent"
            variant="outline"
            size="sm"
            disabled={!hasSelection}
            onClick={() => dispatch(compositionActions.moveSelected({ direction: "out" }))}
          >
            <IconChevronLeft />
          </IconButton>
          <IconButton
            label="Move into the previous sibling"
            variant="outline"
            size="sm"
            disabled={!hasSelection}
            onClick={() => dispatch(compositionActions.moveSelected({ direction: "in" }))}
          >
            <IconChevronRight />
          </IconButton>
          <IconButton
            label="Remove the selected component"
            variant="outline"
            tone="danger"
            size="sm"
            disabled={!hasSelection}
            onClick={() => dispatch(compositionActions.removeSelected(undefined))}
          >
            <IconTrash />
          </IconButton>
        </ButtonGroup>
        <span className="studio-toolbar-row__spacer studio-toolbar-row">
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              dispatch(
                compositionActions.replaceComposition({
                  composition: emptyComposition(),
                  name: "Untitled composition",
                  savedId: null,
                  message: "New composition. Undo brings the previous one back.",
                }),
              )
            }
          >
            New
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShowShortcuts(true)}>
            <IconCommand /> Shortcuts
          </Button>
        </span>
      </div>
      <AddComponentDialog open={adding} onOpenChange={setAdding} />
      <ShortcutsDialog open={showShortcuts} onOpenChange={setShowShortcuts} />
    </div>
  );
}
