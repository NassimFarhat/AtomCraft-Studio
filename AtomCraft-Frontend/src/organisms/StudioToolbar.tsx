import { useState } from "react";
import { Button, ButtonGroup, IconButton, IconCommand, IconPlus, Input, Text, VisuallyHidden } from "@atomscraft/react";
import { useNavigate } from "react-router-dom";
import { compositionActions, emptyComposition } from "@/features/composition/compositionSlice";
import { useSaveComposition } from "@/hooks/useSaveComposition";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { AddComponentDialog } from "./AddComponentDialog";
import { ExportMenu } from "./ExportMenu";
import { ShortcutsDialog } from "./ShortcutsDialog";

export interface StudioToolbarProps {
  codeOpen: boolean;
  onToggleCode: () => void;
}

/** Document-level actions: name, history, add, code, save and export. Node actions live on the canvas. */
export function StudioToolbar({ codeOpen, onToggleCode }: StudioToolbarProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { name, present, past, future, savedId, dirty } = useAppSelector((state) => state.composition);
  const user = useAppSelector((state) => state.auth.user);
  const { save, saving } = useSaveComposition();
  const [adding, setAdding] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const doSave = async () => {
    const saved = await save({ name, composition: present, id: savedId });
    if (!saved) return;
    dispatch(compositionActions.markSaved({ id: saved.id, name: saved.name }));
    if (!savedId) navigate(`/studio/p/${saved.id}`, { replace: true });
  };

  const startNew = () =>
    dispatch(
      compositionActions.replaceComposition({
        composition: emptyComposition(),
        name: "Untitled composition",
        savedId: null,
        message: "New composition. Undo brings the previous one back.",
      }),
    );

  return (
    <div className="studio-topbar" role="toolbar" aria-label="Composition">
      <label className="studio-topbar__name">
        <VisuallyHidden>Composition name</VisuallyHidden>
        <Input
          size="sm"
          value={name}
          maxLength={80}
          onChange={(event) => dispatch(compositionActions.rename(event.target.value))}
        />
      </label>
      <Text size="xs" tone="secondary" role="status">
        {dirty ? "Unsaved changes" : savedId ? "Saved" : "Not saved"}
      </Text>
      <ButtonGroup aria-label="History">
        <Button
          size="sm"
          variant="ghost"
          tone="neutral"
          disabled={past.length === 0}
          onClick={() => dispatch(compositionActions.undo())}
        >
          Undo
        </Button>
        <Button
          size="sm"
          variant="ghost"
          tone="neutral"
          disabled={future.length === 0}
          onClick={() => dispatch(compositionActions.redo())}
        >
          Redo
        </Button>
      </ButtonGroup>
      <span className="studio-toolbar-row__spacer studio-toolbar-row">
        <Button size="sm" variant="ghost" tone="neutral" onClick={startNew}>
          New
        </Button>
        <IconButton
          label="Keyboard shortcuts"
          size="sm"
          variant="ghost"
          tone="neutral"
          onClick={() => setShowShortcuts(true)}
        >
          <IconCommand />
        </IconButton>
        <Button size="sm" variant="outline" tone="neutral" onClick={() => setAdding(true)}>
          <IconPlus /> Add component
        </Button>
        <Button size="sm" variant={codeOpen ? "soft" : "outline"} aria-pressed={codeOpen} onClick={onToggleCode}>
          Code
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
        />
        <Button size="sm" onClick={() => void doSave()} loading={saving}>
          {user ? "Save" : "Sign in to save"}
        </Button>
      </span>
      <AddComponentDialog open={adding} onOpenChange={setAdding} />
      <ShortcutsDialog open={showShortcuts} onOpenChange={setShowShortcuts} />
    </div>
  );
}
