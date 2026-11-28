import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  IconCircleCheck,
  Stack,
  Text,
} from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { PLANS } from "@atomcraft-studio/shared";
import { uiActions } from "@/features/ui/uiSlice";
import type { UpsellReason } from "@/features/ui/uiSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const COPY: Record<UpsellReason, { title: string; body: string }> = {
  compositions: {
    title: "You have reached your saved composition limit",
    body: `The ${PLANS.free.name} plan keeps ${PLANS.free.limits.maxCompositions} compositions. Delete one you no longer need, or move to ${PLANS.pro.name} for room to keep ${PLANS.pro.limits.maxCompositions}.`,
  },
  ai: {
    title: "You have used today's AI requests",
    body: `The ${PLANS.free.name} plan includes ${PLANS.free.limits.aiRequestsPerDay} AI requests per day. They reset at midnight UTC, or ${PLANS.pro.name} gives you ${PLANS.pro.limits.aiRequestsPerDay} a day.`,
  },
};

/** A friendly stop instead of a dead end when a free-plan limit is reached. */
export function UpsellDialog() {
  const dispatch = useAppDispatch();
  const reason = useAppSelector((state) => state.ui.upsell);
  const copy = reason ? COPY[reason] : null;
  const dismiss = () => dispatch(uiActions.hideUpsell());

  return (
    <Dialog open={reason !== null} onOpenChange={(open) => !open && dismiss()}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{copy?.title ?? "Plan limit"}</DialogTitle>
          <DialogDescription>{copy?.body ?? ""}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Stack gap="3">
            <Text weight="semibold">What {PLANS.pro.name} adds</Text>
            <Stack gap="2" asChild>
              <ul aria-label={`${PLANS.pro.name} plan features`} className="studio-plain-list">
                {PLANS.pro.features.map((feature) => (
                  <li key={feature}>
                    <Text size="sm">
                      <IconCircleCheck /> {feature}
                    </Text>
                  </li>
                ))}
              </ul>
            </Stack>
            <Text size="sm" tone="secondary">
              Upgrading here is a demo: it only changes your plan, and no payment is taken.
            </Text>
          </Stack>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" tone="neutral" onClick={dismiss}>
            Not now
          </Button>
          <Button asChild onClick={dismiss}>
            <NavLink to="/pricing">See plans</NavLink>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
