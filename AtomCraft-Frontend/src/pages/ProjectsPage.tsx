import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Grid,
  Heading,
  Skeleton,
  toast,
} from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { refreshUsage } from "@/features/auth/authSlice";
import { uiActions } from "@/features/ui/uiSlice";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { SectionHeading } from "@/molecules/SectionHeading";
import { UsageMeter } from "@/molecules/UsageMeter";
import { compositionsApi } from "@/services/api";
import { ApiError } from "@/services/http";
import { useAppDispatch } from "@/store/hooks";
import type { CompositionSummary } from "@/types";

type LoadState =
  { status: "loading" } | { status: "error"; message: string } | { status: "ready"; items: CompositionSummary[] };

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/** The signed-in user's saved compositions: open, delete, or start a new one. */
export function ProjectsPage() {
  usePageTitle("My projects");
  useHashFocus();
  const dispatch = useAppDispatch();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  const load = useCallback((signal?: AbortSignal) => {
    setState({ status: "loading" });
    compositionsApi
      .list()
      .then((items) => !signal?.aborted && setState({ status: "ready", items }))
      .catch((error: unknown) => {
        if (signal?.aborted) return;
        setState({
          status: "error",
          message: error instanceof ApiError ? error.message : "Could not load your projects.",
        });
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const remove = async (item: CompositionSummary) => {
    try {
      await compositionsApi.remove(item.id);
      setState((current) =>
        current.status === "ready"
          ? { status: "ready", items: current.items.filter((i) => i.id !== item.id) }
          : current,
      );
      dispatch(uiActions.announce(`${item.name} deleted.`));
      toast.success(`Deleted ${item.name}`);
      void dispatch(refreshUsage());
    } catch {
      toast.error("Could not delete the project");
    }
  };

  return (
    <div className="studio-container studio-section">
      <Heading level={1} size="2">
        My projects
      </Heading>
      <UsageMeter />
      <section id="projects-list" aria-labelledby="projects-list-heading" className="studio-section">
        <SectionHeading sectionId="projects-list" name="saved compositions" level={2} size={3}>
          Saved compositions
        </SectionHeading>
        {state.status === "loading" ? (
          <div role="status" aria-label="Loading your projects" className="studio-controls">
            <Skeleton height="5rem" />
            <Skeleton height="5rem" />
          </div>
        ) : null}
        {state.status === "error" ? (
          <Alert
            tone="danger"
            title="We could not load your projects"
            role="alert"
            actions={
              <Button size="sm" onClick={() => load()}>
                Try again
              </Button>
            }
          >
            {state.message}
          </Alert>
        ) : null}
        {state.status === "ready" && state.items.length === 0 ? (
          <EmptyState
            title="No saved compositions yet"
            description="Build something in the Studio and save it to find it here."
            actions={
              <Button asChild>
                <NavLink to="/studio">Open the Studio</NavLink>
              </Button>
            }
          />
        ) : null}
        {state.status === "ready" && state.items.length > 0 ? (
          <Grid gap="4" minItemWidth="16rem">
            {state.items.map((item) => (
              <Card key={item.id} variant="outline">
                <CardHeader>
                  <CardTitle>{item.name}</CardTitle>
                  <CardDescription>Updated {formatDate(item.updatedAt)}</CardDescription>
                </CardHeader>
                <CardContent />
                <CardFooter>
                  <Button asChild size="sm">
                    <NavLink to={`/studio/p/${item.id}`}>Open</NavLink>
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger>
                      <Button size="sm" variant="outline" tone="danger">
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent
                      title={`Delete â€œ${item.name}â€?`}
                      description="This permanently removes the composition from your account."
                      confirmLabel="Delete"
                      cancelLabel="Keep it"
                      tone="danger"
                      onConfirm={() => void remove(item)}
                    />
                  </AlertDialog>
                </CardFooter>
              </Card>
            ))}
          </Grid>
        ) : null}
      </section>
    </div>
  );
}
