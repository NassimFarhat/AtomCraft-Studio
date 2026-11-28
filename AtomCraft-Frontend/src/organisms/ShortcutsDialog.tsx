import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Kbd,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@atomscraft/react";
import { SHORTCUTS } from "@/hooks/useStudioShortcuts";

export interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Documents every keyboard shortcut. Each one also has a visible button in the toolbar. */
export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            They work while focus is on the canvas or the outline. Typing in a field is never intercepted.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Keys</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SHORTCUTS.map((shortcut) => (
                <TableRow key={shortcut.keys}>
                  <TableCell>
                    <Kbd>{shortcut.keys}</Kbd>
                  </TableCell>
                  <TableCell>{shortcut.action}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
