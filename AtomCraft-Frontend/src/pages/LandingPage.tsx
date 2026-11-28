import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Heading,
  Stack,
  Text,
} from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { COMPOSITION_SCHEMA, DEFAULT_THEME, PLANS } from "@atomcraft-studio/shared";
import type { Composition } from "@atomcraft-studio/shared";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { CompositionRenderer } from "@/molecules/CompositionRenderer";
import { SectionHeading } from "@/molecules/SectionHeading";
import { SkipBar } from "@/molecules/SkipBar";
import { INSTALL_COMMAND } from "@/codegen/generate";
import {
  LEVEL_BLURBS,
  LEVEL_LABELS,
  catalogueComponents,
  componentSectionId,
  groupByLevel,
  registry,
} from "@/registry";
import { InstallLine } from "@/molecules/InstallLine";

const SKIP = [
  { id: "hero", label: "Skip to introduction" },
  { id: "catalogue", label: "Skip to the full catalogue" },
  { id: "features", label: "Skip to how it works" },
];

const HERO_DEMO: Composition = {
  schema: COMPOSITION_SCHEMA,
  package: registry.package,
  theme: { ...DEFAULT_THEME, theme: "violet" },
  root: {
    id: "n1",
    component: "Card",
    props: { variant: "elevated" },
    children: [
      {
        id: "n2",
        component: "CardHeader",
        props: {},
        children: [
          { id: "n3", component: "CardTitle", props: {}, children: ["Launch checklist"] },
          { id: "n4", component: "CardDescription", props: {}, children: ["Built with real AtomCraft components"] },
        ],
      },
      {
        id: "n5",
        component: "CardContent",
        props: {},
        children: [
          {
            id: "n6",
            component: "Stack",
            props: { gap: "3" },
            children: [
              { id: "n7", component: "ProgressBar", props: { value: 72, "aria-label": "Launch progress" } },
              { id: "n8", component: "Switch", props: { defaultChecked: true, "aria-label": "Notify the team" } },
              { id: "n9", component: "Button", props: { variant: "solid", tone: "primary" }, children: ["Ship it"] },
            ],
          },
        ],
      },
    ],
  },
};

const STEPS = [
  {
    title: "1. Pick a component",
    body: "Browse every component of the published package, with a live preview of each.",
  },
  {
    title: "2. Set its real props",
    body: "Controls come from the package's own type declarations: every option is a real prop.",
  },
  {
    title: "3. Compose a screen",
    body: "Add components to the canvas, nest and reorder them, or let Gemini draft a layout.",
  },
  { title: "4. Export", body: "Copy React (TSX or JSX) that imports @atomscraft/react, or save the composition JSON." },
];
export function LandingPage() {
  usePageTitle("Explore, compose and export AtomCraft");
  useHashFocus();
  const groups = groupByLevel(catalogueComponents());
  const total = catalogueComponents().length;

  return (
    <>
      <SkipBar targets={SKIP} />
      <section id="hero" className="studio-hero" aria-labelledby="hero-heading">
        <div className="studio-container studio-container--wide studio-hero__grid">
          <Stack gap="6" className="studio-hero__lead">
            <Badge variant="soft" tone="primary">
              {registry.package.name} {registry.package.version}
            </Badge>
            <Heading id="hero-heading" level={1} size="display-lg" data-section-heading="" tabIndex={-1}>
              See every AtomCraft component, then build with it.
            </Heading>
            <Text size="lg" tone="secondary">
              Tune real props live, compose interfaces on a canvas, let Gemini draft a layout, and export code that
              imports only the published packages.
            </Text>
            <div className="studio-toolbar-row">
              <Button asChild size="lg">
                <NavLink to="/explorer">Explore {total} components</NavLink>
              </Button>
              <Button asChild size="lg" variant="outline">
                <NavLink to="/studio">Open the Studio</NavLink>
              </Button>
            </div>
            <InstallLine />
          </Stack>
          <div aria-hidden="true" inert>
            <CompositionRenderer composition={HERO_DEMO} />
          </div>
        </div>
      </section>

      <section id="catalogue" className="studio-section" aria-labelledby="catalogue-heading">
        <div className="studio-container studio-container--wide">
          <SectionHeading sectionId="catalogue" name="the full catalogue" level={2} size={3}>
            The full catalogue, level by level
          </SectionHeading>
          <p className="studio-muted studio-prose">
            Atomic Design from the smallest control to a page template. Every name below links to its playground.
          </p>
          <div className="studio-level-grid">
            {groups.map(({ level, components }) => (
              <Card key={level} variant="outline">
                <CardHeader>
                  <CardTitle>
                    {LEVEL_LABELS[level]} <Badge variant="soft">{components.length}</Badge>
                  </CardTitle>
                  <CardDescription>{LEVEL_BLURBS[level]}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="studio-toolbar-row studio-plain-list" aria-label={`${LEVEL_LABELS[level]} components`}>
                    {components.map((component) => (
                      <li key={component.name}>
                        <Button asChild variant="soft" size="xs">
                          <NavLink to={`/explorer#${componentSectionId(component.name)}`}>{component.name}</NavLink>
                        </Button>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="studio-section" aria-labelledby="features-heading">
        <div className="studio-container studio-container--wide">
          <SectionHeading sectionId="features" name="features" level={2} size={3}>
            How it works
          </SectionHeading>
          <div className="studio-level-grid">
            {STEPS.map((feature) => (
              <Card key={feature.title} variant="outline">
                <CardHeader>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>{feature.body}</CardContent>
              </Card>
            ))}
          </div>
          <div>
            <Text tone="secondary">
              Free forever for exploring and building. Pro (${PLANS.pro.priceMonthly}/month) adds room for more projects
              and AI requests. <NavLink to="/pricing">See pricing</NavLink>. Install: <code>{INSTALL_COMMAND}</code>
            </Text>
          </div>
        </div>
      </section>
    </>
  );
}
