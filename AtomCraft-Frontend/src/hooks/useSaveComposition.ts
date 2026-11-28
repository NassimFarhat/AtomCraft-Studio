import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@atomscraft/react";
import type { Composition } from "@atomcraft-studio/shared";
import { refreshUsage } from "@/features/auth/authSlice";
import { uiActions } from "@/features/ui/uiSlice";
import { compositionsApi } from "@/services/api";
import { ApiError } from "@/services/http";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { SavedComposition } from "@/types";

/**
 * Saves a composition to the signed-in user's account. Guests are sent to sign
 * in; hitting the free-plan limit opens the upsell dialog instead of failing.
 */
export function useSaveComposition() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [saving, setSaving] = useState(false);

  const save = useCallback(
    async (input: { name: string; composition: Composition; id?: string | null }): Promise<SavedComposition | null> => {
      if (!user) {
        toast.info("Sign in to save", { description: "Your compositions are stored in your account." });
        navigate("/login", { state: { from: window.location.pathname + window.location.search } });
        return null;
      }
      setSaving(true);
      try {
        const saved = input.id
          ? await compositionsApi.update(input.id, { name: input.name, composition: input.composition })
          : await compositionsApi.create({ name: input.name, composition: input.composition });
        void dispatch(refreshUsage());
        dispatch(uiActions.announce(`Saved ${saved.name}.`));
        return saved;
      } catch (error) {
        if (error instanceof ApiError && error.code === "PLAN_LIMIT") dispatch(uiActions.showUpsell("compositions"));
        else {
          const message = error instanceof ApiError ? error.message : "Saving failed.";
          toast.error("Could not save", { description: message });
          dispatch(uiActions.announce(`Could not save. ${message}`));
        }
        return null;
      } finally {
        setSaving(false);
      }
    },
    [dispatch, navigate, user],
  );

  return { save, saving };
}
