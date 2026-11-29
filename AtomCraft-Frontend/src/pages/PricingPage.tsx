import { useEffect, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  ConfirmationDialog,
  ConfirmationDialogContent,
  ConfirmationDialogTrigger,
  Heading,
  PricingTable,
  Text,
  toast,
} from "@atomscraft/react";
import { useNavigate } from "react-router-dom";
import { PLANS, isPlanId } from "@atomcraft-studio/shared";
import type { PlanDefinition, PlanId } from "@atomcraft-studio/shared";
import { changePlan } from "@/features/auth/authSlice";
import { uiActions } from "@/features/ui/uiSlice";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { SkipBar } from "@/molecules/SkipBar";
import { StudioBreadcrumb } from "@/molecules/StudioBreadcrumb";
import { UsageMeter } from "@/molecules/UsageMeter";
import { plansApi } from "@/services/api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const SKIP = [
  { id: "pricing-plans", label: "Skip to plans" },
  { id: "pricing-faq", label: "Skip to questions" },
];

const FAQ = [
  {
    q: "Is the upgrade real?",
    a: "No. This is a demonstration: upgrading only changes the plan on your account and the limits that go with it. No card is requested and nothing is charged.",
  },
  {
    q: "What happens at the free limits?",
    a: "You will see a dialog that explains what was reached and what Pro adds. Nothing is deleted, and you can dismiss it and keep working.",
  },
  {
    q: "Can I go back to Free?",
    a: "Yes, at any time. Compositions above the Free limit stay yours, you just cannot add more until you are under it.",
  },
];

/** Plans are loaded from the API (so the limits stay in one place) and fall back to the shared defaults. */
export function PricingPage() {
  usePageTitle(
    "Pricing",
    "Simple, transparent pricing for AtomCraft Studio. Start free and scale as your team grows.",
  );
  useHashFocus();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [plans, setPlans] = useState<PlanDefinition[]>(Object.values(PLANS));
  const [pending, setPending] = useState<PlanId | null>(null);
  const [confirm, setConfirm] = useState<PlanId | null>(null);

  useEffect(() => {
    let cancelled = false;
    plansApi
      .list()
      .then((list) => !cancelled && list.length > 0 && setPlans(list))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const choose = (id: string) => {
    if (!isPlanId(id)) return;
    if (!user) {
      navigate("/register", { state: { from: "/pricing" } });
      return;
    }
    if (id === user.plan) {
      toast.info(`You are already on the ${PLANS[id].name} plan`);
      return;
    }
    setConfirm(id);
  };

  const apply = async (id: PlanId) => {
    setPending(id);
    const result = await dispatch(changePlan(id));
    setPending(null);
    setConfirm(null);
    if (result.meta.requestStatus === "fulfilled") {
      dispatch(uiActions.announce(`You are now on the ${PLANS[id].name} plan.`));
      toast.success(`You are now on the ${PLANS[id].name} plan`, { description: "Demo only: no payment was taken." });
    } else {
      toast.error("The plan could not be changed");
    }
  };

  return (
    <div className="studio-container studio-section studio-pricing-page">
      <SkipBar targets={SKIP} />
      <StudioBreadcrumb current="Pricing" />
      <header className="studio-pricing-page__header">
        <Heading level={1} size="2">
          Pricing
        </Heading>
        <Text className="studio-prose" tone="secondary">
          Everything for exploring and building is free. Pro makes room for more saved projects and AI requests.
        </Text>
      </header>
      <div className="studio-pricing-page__notice">
        <Alert tone="info" title="Demo upgrade">
          Upgrading is a mock flow for demonstration. It changes your plan and limits, and takes no payment.
        </Alert>
      </div>

      {user ? (
        <Card variant="outline" className="studio-pricing-page__usage-card">
          <CardHeader>
            <CardTitle>Plan usage</CardTitle>
            <CardDescription>Your current limits are shared with Projects and the Studio.</CardDescription>
          </CardHeader>
          <CardContent>
            <UsageMeter />
          </CardContent>
        </Card>
      ) : null}

      <section id="pricing-plans" aria-labelledby="pricing-plans-heading" className="studio-pricing-page__plans">
        <div className="studio-page-section-heading">
          <Heading id="pricing-plans-heading" level={2} size="3">
            Plans
          </Heading>
        </div>
        <PricingTable
          label="Plan comparison"
          actionLabel={user ? "Choose this plan" : "Get started"}
          periodLabel="month"
          plans={plans.map((plan) => ({
            id: plan.id,
            name: user?.plan === plan.id ? `${plan.name} (current)` : plan.name,
            amount: plan.priceMonthly,
            currency: "USD",
            period: "month",
            description: plan.tagline,
            features: plan.features,
            featured: Boolean(plan.highlighted),
          }))}
          onSelectPlan={choose}
        />
      </section>

      <ConfirmationDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <ConfirmationDialogTrigger>
          <span hidden />
        </ConfirmationDialogTrigger>
        <ConfirmationDialogContent
          title={confirm ? `Switch to ${PLANS[confirm].name}?` : "Switch plan?"}
          description="Demo only: your plan and limits change immediately. No payment is requested."
          confirmLabel={pending ? "Switching..." : "Switch plan"}
          cancelLabel="Cancel"
          loading={pending !== null}
          onConfirm={() => confirm && void apply(confirm)}
        />
      </ConfirmationDialog>

      <section id="pricing-faq" aria-labelledby="pricing-faq-heading" className="studio-pricing-page__faq">
        <div className="studio-page-section-heading">
          <Heading id="pricing-faq-heading" level={2} size="3">
            Questions
          </Heading>
        </div>
        <Accordion type="single" collapsible>
          {FAQ.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        {user ? null : (
          <p>
            <Button onClick={() => navigate("/register")}>Create a free account</Button>
          </p>
        )}
      </section>
    </div>
  );
}
