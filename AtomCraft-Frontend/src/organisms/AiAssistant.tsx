import { useEffect, useId, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  IconButton,
  IconSparkles,
  IconX,
  Message,
  PromptInput,
  SegmentedControl,
  Spinner,
  Text,
} from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import type { Composition } from "@atomcraft-studio/shared";
import { generateCode } from "@/codegen/generate";
import { refreshUsage } from "@/features/auth/authSlice";
import { uiActions } from "@/features/ui/uiSlice";
import { useAiTarget } from "@/hooks/useAiTarget";
import { useCopy } from "@/hooks/useCopy";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { registry } from "@/registry";
import { aiApi } from "@/services/api";
import { ApiError } from "@/services/http";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { AiMode } from "@/types";

interface ChatEntry {
  id: number;
  role: "user" | "assistant" | "error";
  text: string;
  composition?: Composition;
  removed?: string[];
}

const MODES = [
  { value: "generate", label: "New" },
  { value: "modify", label: "Edit" },
  { value: "explain", label: "Explain" },
];

const HINT: Record<AiMode, string> = {
  generate: "Describe what to build, for example “a form with name, email, a select and a submit button”.",
  modify: "Describe a change to the current composition or selection, for example “make this button danger”.",
  explain: "Ask what the current composition does and how it is built.",
};

/** Maps an API failure to something a person can act on. */
function describeError(error: unknown): { message: string; upsell: boolean } {
  if (error instanceof ApiError) {
    if (error.code === "PLAN_LIMIT")
      return { message: "You have used today's AI requests on your plan.", upsell: true };
    if (error.status === 429) {
      const wait = error.retryAfter ? ` Try again in ${error.retryAfter} seconds.` : " Wait a moment and try again.";
      return { message: `Too many requests.${wait}`, upsell: false };
    }
    if (error.status === 401)
      return { message: "Your session expired. Sign in again to keep using the assistant.", upsell: false };
    return { message: error.message, upsell: false };
  }
  return { message: "The assistant could not answer. Try again.", upsell: false };
}

/**
 * Floating AI assistant for the playground and the composition studio.
 * A non-modal dialog: Escape closes it and returns focus to the launcher.
 */
export function AiAssistant() {
  const dispatch = useAppDispatch();
  const { surface, composition, selectedId, apply } = useAiTarget();
  const user = useAppSelector((state) => state.auth.user);
  const open = useAppSelector((state) => state.ui.aiOpen);
  const [mode, setMode] = useState<AiMode>("generate");
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState<Composition | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const idCounter = useRef(0);
  const titleId = useId();
  const { copy } = useCopy();

  // Focus the panel when it opens; hand focus back to the launcher when it closes.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>("textarea, a, button")?.focus();
    else if (wasOpen.current) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // Stop an in-flight request when the assistant unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  if (!surface) return null;

  const close = () => {
    abortRef.current?.abort();
    dispatch(uiActions.setAiOpen(false));
  };

  const push = (entry: Omit<ChatEntry, "id">) => setEntries((list) => [...list, { ...entry, id: ++idCounter.current }]);

  const submit = async (prompt: string) => {
    const text = prompt.trim();
    if (!text || pending || !composition) return;
    push({ role: "user", text });
    setPending(true);
    dispatch(uiActions.announce("Asking the assistant."));
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await aiApi.compose(
        { mode, prompt: text, composition, ...(selectedId ? { selectedNodeId: selectedId } : {}) },
        controller.signal,
      );
      push({
        role: "assistant",
        text: response.explanation,
        ...(response.composition ? { composition: response.composition } : {}),
        ...(response.removed?.length ? { removed: response.removed } : {}),
      });
      dispatch(
        uiActions.announce(`Assistant replied. ${response.composition ? "A composition is ready to apply." : ""}`),
      );
      void dispatch(refreshUsage());
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        push({ role: "error", text: "Request cancelled." });
        dispatch(uiActions.announce("Request cancelled."));
      } else {
        const { message, upsell } = describeError(error);
        push({ role: "error", text: message });
        dispatch(uiActions.announce(message));
        if (upsell) dispatch(uiActions.showUpsell("ai"));
      }
    } finally {
      setPending(false);
      abortRef.current = null;
    }
  };

  return (
    <>
      {!open ? (
        <div className="studio-launcher">
          <Button
            ref={launcherRef}
            onClick={() => dispatch(uiActions.setAiOpen(true))}
            aria-haspopup="dialog"
            aria-expanded={false}
          >
            <IconSparkles /> AI assistant
          </Button>
        </div>
      ) : (
        <div
          ref={panelRef}
          id="ai-assistant"
          className="studio-ai-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close();
            }
          }}
        >
          <div className="studio-ai-panel__header">
            <Text id={titleId} weight="semibold">
              <IconSparkles /> AI assistant
            </Text>
            <IconButton label="Close the AI assistant" variant="ghost" tone="neutral" size="sm" onClick={close}>
              <IconX />
            </IconButton>
          </div>

          {!user ? (
            <div className="studio-ai-panel__log">
              <Alert tone="info" title="Sign in to use the AI assistant">
                Describe an interface and Gemini builds it for you. Create a free account to try it.
              </Alert>
              <div className="studio-toolbar-row">
                <Button asChild>
                  <NavLink to="/login" onClick={close}>
                    Sign in
                  </NavLink>
                </Button>
                <Button asChild variant="outline" tone="neutral">
                  <NavLink to="/register" onClick={close}>
                    Create account
                  </NavLink>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="studio-ai-panel__log" role="log" aria-live="polite" aria-label="Assistant conversation">
                {entries.length === 0 ? (
                  <Text size="sm" tone="secondary">
                    {HINT[mode]}
                  </Text>
                ) : null}
                {entries.map((entry) => (
                  <Message
                    key={entry.id}
                    author={entry.role === "user" ? "You" : "Assistant"}
                    direction={entry.role === "user" ? "outgoing" : "incoming"}
                  >
                    {entry.role === "error" ? (
                      <Alert tone="danger" role="alert">
                        {entry.text}
                      </Alert>
                    ) : (
                      entry.text
                    )}
                    {entry.removed?.length ? (
                      <Text size="xs" tone="secondary">
                        Removed {entry.removed.length} unsupported item{entry.removed.length === 1 ? "" : "s"} from the
                        answer.
                      </Text>
                    ) : null}
                    {entry.composition ? (
                      <span className="studio-toolbar-row">
                        <Button
                          size="sm"
                          onClick={() => {
                            apply(entry.composition as Composition);
                            dispatch(uiActions.announce("Composition applied."));
                          }}
                        >
                          Apply to {surface === "studio" ? "canvas" : "playground"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          tone="neutral"
                          onClick={() => setPreview(entry.composition ?? null)}
                        >
                          Preview
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          tone="neutral"
                          onClick={() => void copy(generateCode(entry.composition as Composition, registry), "Code")}
                        >
                          Copy code
                        </Button>
                      </span>
                    ) : null}
                  </Message>
                ))}
                {pending ? (
                  <div className="studio-toolbar-row" role="status">
                    <Spinner label="The assistant is thinking" size="sm" />
                    <Text size="sm">Thinking…</Text>
                    <Button size="sm" variant="outline" tone="neutral" onClick={() => abortRef.current?.abort()}>
                      Cancel
                    </Button>
                  </div>
                ) : null}
              </div>
              <div className="studio-ai-panel__footer">
                <SegmentedControl
                  label="Assistant mode"
                  options={MODES}
                  value={mode}
                  onValueChange={(next) => setMode(next as AiMode)}
                />
                <PromptInput
                  inputLabel="Message to the assistant"
                  submitLabel="Send"
                  placeholder={
                    mode === "generate"
                      ? "Describe an interface…"
                      : mode === "modify"
                        ? "Describe a change…"
                        : "Ask a question…"
                  }
                  loading={pending}
                  rows={2}
                  onSubmit={(value) => void submit(value)}
                />
                <Badge variant="soft" tone="neutral" size="sm">
                  {mode === "modify" && selectedId
                    ? "Editing the selected component"
                    : "AI may make mistakes. Review before applying."}
                </Badge>
              </div>
            </>
          )}
        </div>
      )}

      <Dialog open={preview !== null} onOpenChange={(next) => !next && setPreview(null)}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Preview of the AI composition</DialogTitle>
          </DialogHeader>
          <DialogBody>{preview ? <CompositionRenderer composition={preview} /> : null}</DialogBody>
          <DialogFooter>
            <DialogClose>
              <Button variant="outline" tone="neutral">
                Close
              </Button>
            </DialogClose>
            <Button
              onClick={() => {
                if (preview) apply(preview);
                setPreview(null);
              }}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
