import { COMPOSITION_SCHEMA, DEFAULT_THEME, createIdFactory, getRegistry, instantiate } from "@atomcraft-studio/shared";
import type { Composition, CompositionTheme, ExampleNode, PropValue } from "@atomcraft-studio/shared";

/** Starting points built only from real library components. A test validates every one. */
export interface Template {
  id: string;
  name: string;
  description: string;
  category: "Dashboard" | "Forms" | "Marketing" | "Settings";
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
    category: "Forms",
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
    category: "Marketing",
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
    category: "Dashboard",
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
    category: "Settings",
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
  {
    id: "launch-hero",
    name: "Product launch hero",
    description: "A focused marketing hero with badge, headline, supporting copy and actions.",
    category: "Marketing",
    root: n("Container", { size: "lg" }, [
      n("Stack", { gap: "6", align: "center" }, [
        n("Badge", { tone: "primary", variant: "soft" }, ["Now available"]),
        n("Heading", { level: 1, size: "display-md" }, ["Build a clearer product experience"]),
        n("Text", { size: "lg", tone: "secondary" }, [
          "Compose accessible interfaces from real AtomCraft components and export production-ready React code.",
        ]),
        n("FormActions", { align: "between" }, [
          n("Button", { size: "lg" }, ["Start building"]),
          n("Button", { size: "lg", variant: "outline", tone: "neutral" }, ["View components"]),
        ]),
      ]),
    ]),
  },
  {
    id: "contact-form",
    name: "Contact form",
    description: "A complete contact card with accessible fields, guidance and a submit action.",
    category: "Forms",
    root: n("Container", { size: "sm" }, [
      n("Card", { variant: "outline" }, [
        n("CardHeader", {}, [
          n("CardTitle", {}, ["Talk to our team"]),
          n("CardDescription", {}, ["Tell us what you are building and we will get back to you."]),
        ]),
        n("CardContent", {}, [
          n("Stack", { gap: "4" }, [
            n("Field", { label: "Name", required: true }, [n("Input", { placeholder: "Ada Lovelace" })]),
            n("Field", { label: "Work email", required: true }, [
              n("Input", { type: "email", placeholder: "ada@example.com" }),
            ]),
            n("Field", { label: "Project", description: "A short overview is enough." }, [
              n("Textarea", { placeholder: "We are building…", resize: "vertical" }),
            ]),
            n("Button", { block: true }, ["Send message"]),
          ]),
        ]),
      ]),
    ]),
  },
  {
    id: "team-overview",
    name: "Team overview",
    description: "Team presence and project health arranged with avatars, stats and a responsive grid.",
    category: "Dashboard",
    root: n("Container", { size: "lg" }, [
      n("Stack", { gap: "5" }, [
        n("Stack", { gap: "2" }, [
          n("Heading", { level: 2 }, ["Design systems team"]),
          n("Text", { tone: "secondary" }, ["A quick view of the people and work moving this week."]),
        ]),
        n("AvatarGroup", { max: 4, size: "lg" }, [
          n("Avatar", { name: "Ada Lovelace", fallback: "AL", status: "online" }),
          n("Avatar", { name: "Grace Hopper", fallback: "GH", status: "online" }),
          n("Avatar", { name: "Margaret Hamilton", fallback: "MH", status: "away" }),
          n("Avatar", { name: "Alan Turing", fallback: "AT", status: "busy" }),
        ]),
        n("Grid", { gap: "4", minItemWidth: "12rem" }, [
          n("StatCard", { label: "Components", value: "163", trend: "up", delta: "+12" }),
          n("StatCard", { label: "Coverage", value: "94%", trend: "up", delta: "+3%" }),
          n("StatCard", { label: "Open reviews", value: "7", trend: "down", delta: "-2" }),
        ]),
      ]),
    ]),
  },
  {
    id: "release-status",
    name: "Release status",
    description: "A concise release panel with progress, status feedback and clear actions.",
    category: "Settings",
    root: n("Container", { size: "md" }, [
      n("Card", { variant: "elevated" }, [
        n("CardHeader", {}, [
          n("CardTitle", {}, ["Release 0.4.0"]),
          n("CardDescription", {}, ["Final checks before publishing the next package version."]),
        ]),
        n("CardContent", {}, [
          n("Stack", { gap: "4" }, [
            n("ProgressBar", { value: 84, tone: "primary", "aria-label": "Release readiness" }),
            n("Alert", { tone: "success", title: "Automated checks passed" }, [
              "Build, types and component examples are ready for review.",
            ]),
          ]),
        ]),
        n("CardFooter", {}, [
          n("FormActions", { align: "end" }, [
            n("Button", { variant: "outline", tone: "neutral" }, ["View report"]),
            n("Button", {}, ["Review release"]),
          ]),
        ]),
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
