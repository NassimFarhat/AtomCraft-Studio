import { COMPOSITION_SCHEMA, DEFAULT_THEME, createIdFactory, getRegistry, instantiate } from "@atomcraft-studio/shared";
import type { Composition, CompositionTheme, ExampleNode, PropValue } from "@atomcraft-studio/shared";

/** Starting points built only from real library components. A test validates every one. */
export interface Template {
  id: string;
  name: string;
  description: string;
  root: ExampleNode;
}

const n = (
  component: string,
  props: Record<string, PropValue> = {},
  children?: (ExampleNode | string)[],
): ExampleNode => ({
  component,
  props,
  ...(children ? { children } : {}),
});

export const TEMPLATES: Template[] = [
  {
    id: "sign-in",
    name: "Sign-in card",
    description: "Card, Field, Input, PasswordInput, Checkbox and Button.",
    root: n("Container", { size: "sm" }, [
      n("Card", { variant: "elevated" }, [
        n("CardHeader", {}, [
          n("CardTitle", {}, ["Welcome back"]),
          n("CardDescription", {}, ["Sign in to continue to your workspace."]),
        ]),
        n("CardContent", {}, [
          n("Stack", { gap: "4" }, [
            n("Field", { label: "Email" }, [n("Input", { type: "email", placeholder: "ada@example.com" })]),
            n("Field", { label: "Password" }, [n("PasswordInput", { placeholder: "Your password" })]),
            n("Field", { label: "Remember me", layout: "inline" }, [n("Checkbox")]),
            n("Button", { variant: "solid", tone: "primary", block: true }, ["Sign in"]),
          ]),
        ]),
      ]),
    ]),
  },
  {
    id: "pricing",
    name: "Pricing card",
    description: "Badge, PriceDisplay, Text and a call to action.",
    root: n("Container", { size: "sm" }, [
      n("Card", { variant: "outline" }, [
        n("CardHeader", {}, [
          n("Badge", { tone: "primary", variant: "soft" }, ["Most popular"]),
          n("CardTitle", {}, ["Pro"]),
          n("PriceDisplay", { amount: 10, currency: "USD" }),
        ]),
        n("CardContent", {}, [
          n("Stack", { gap: "2" }, [
            n("Text", {}, ["100 saved compositions"]),
            n("Text", {}, ["100 AI requests per day"]),
            n("Text", { tone: "secondary" }, ["Cancel any time."]),
          ]),
        ]),
        n("CardFooter", {}, [n("Button", { block: true }, ["Upgrade to Pro"])]),
      ]),
    ]),
  },
  {
    id: "dashboard",
    name: "Analytics overview",
    description: "StatCard, ProgressBar and Alert in a responsive Grid.",
    root: n("Stack", { gap: "4" }, [
      n("Heading", { level: 2 }, ["This week"]),
      n("Grid", { gap: "4", minItemWidth: "12rem" }, [
        n("StatCard", { label: "Visitors", value: "24,310", trend: "up", delta: "+12%" }),
        n("StatCard", { label: "Sign-ups", value: "1,204", trend: "up", delta: "+4%" }),
        n("StatCard", { label: "Churn", value: "1.8%", trend: "down", delta: "-0.3%" }),
      ]),
      n("Card", {}, [
        n("CardHeader", {}, [n("CardTitle", {}, ["Quarterly goal"])]),
        n("CardContent", {}, [n("ProgressBar", { value: 68, "aria-label": "Quarterly goal" })]),
      ]),
      n("Alert", { tone: "success", title: "All systems normal" }, ["No incidents in the last 30 days."]),
    ]),
  },
  {
    id: "settings",
    name: "Settings panel",
    description: "Tabs with Switch fields and form actions.",
    root: n("Stack", { gap: "4" }, [
      n("Heading", { level: 2 }, ["Settings"]),
      n("Tabs", { defaultValue: "general" }, [
        n("TabsList", {}, [
          n("TabsTrigger", { value: "general" }, ["General"]),
          n("TabsTrigger", { value: "alerts" }, ["Notifications"]),
        ]),
        n("TabsContent", { value: "general" }, [
          n("Stack", { gap: "3" }, [
            n("Field", { label: "Workspace name" }, [n("Input", { placeholder: "Acme" })]),
            n("Field", { label: "Public profile", layout: "inline" }, [n("Switch")]),
          ]),
        ]),
        n("TabsContent", { value: "alerts" }, [
          n("Field", { label: "Email me about new releases", layout: "inline" }, [
            n("Switch", { defaultChecked: true }),
          ]),
        ]),
      ]),
      n("FormActions", { align: "end" }, [
        n("Button", { variant: "outline" }, ["Cancel"]),
        n("Button", {}, ["Save changes"]),
      ]),
    ]),
  },
];

/** A template as a fresh composition, in the given theme. */
export function templateComposition(template: Template, theme: Partial<CompositionTheme> = {}): Composition {
  return {
    schema: COMPOSITION_SCHEMA,
    package: getRegistry().package,
    theme: { ...DEFAULT_THEME, ...theme },
    root: instantiate(template.root, createIdFactory()),
  };
}
