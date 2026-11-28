import { useCallback } from "react";
import { useMatch } from "react-router-dom";
import type { Composition } from "@atomcraft-studio/shared";
import { compositionActions } from "@/features/composition/compositionSlice";
import { playgroundActions } from "@/features/playground/playgroundSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export interface AiTarget {
  /** Where the assistant is available. `null` hides the launcher. */
  surface: "playground" | "studio" | null;
  composition: Composition | null;
  selectedId: string | null;
  apply: (composition: Composition) => void;
}

/** Resolves which composition the AI assistant reads and writes on the current page. */
export function useAiTarget(): AiTarget {
  const dispatch = useAppDispatch();
  const onPlayground = useMatch("/components/:name");
  const onStudio = useMatch("/studio/*");
  const playground = useAppSelector((state) => state.playground);
  const studio = useAppSelector((state) => state.composition);

  const apply = useCallback(
    (composition: Composition) => {
      if (onPlayground) dispatch(playgroundActions.applyComposition(composition));
      else if (onStudio) {
        dispatch(
          compositionActions.replaceComposition({ composition, message: "AI composition applied. Undo is available." }),
        );
      }
    },
    [dispatch, onPlayground, onStudio],
  );

  if (onPlayground)
    return { surface: "playground", composition: playground.composition, selectedId: playground.selectedId, apply };
  if (onStudio) return { surface: "studio", composition: studio.present, selectedId: studio.selectedId, apply };
  return { surface: null, composition: null, selectedId: null, apply };
}
