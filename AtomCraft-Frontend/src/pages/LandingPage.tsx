import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Heading,
  IconChart,
  IconCommand,
  IconSparkles,
  IconSun,
  Stat,
  Text,
} from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { THEME_NAMES } from "@atomcraft-studio/shared";
import { STUDIO_CONFIG } from "@/config/studio-config";
import { useHashFocus } from "@/hooks/useHashFocus";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useReveal } from "@/hooks/useReveal";
import { InstallLine } from "@/molecules/InstallLine";
import { SectionHeading } from "@/molecules/SectionHeading";
import { SkipBar } from "@/molecules/SkipBar";
import { HeroPlayground } from "@/organisms/HeroPlayground";
import { TemplateCarousel } from "@/organisms/TemplateCarousel";
import { LEVEL_BLURBS, LEVEL_LABELS, catalogueComponents, groupByLevel, iconComponents, registry } from "@/registry";

const SKIP = [
  { id: "hero", label: "Skip to introduction" },
  { id: "templates", label: "Skip to templates" },
  { id: "themes", label: "Skip to themes" },
  { id: "features", label: "Skip to features" },
  { id: "catalogue", label: "Skip to the catalogue" },
];

const FEATURES = [
  {
    icon: <IconCommand />,
    title: "Real props, no guessing",
    body: "Every control comes from the package's type declarations. If a prop exists, you can set it; if not, it is not there.",
  },
  {
    icon: <IconSparkles />,
    title: "Describe it, get it",
    body: "Gemini drafts a layout from your words, using only existing components and valid props.",
  },
  {
    icon: <IconSun />,
    title: "Every theme axis",
    body: "Light and dark, ten colour themes, density, shape and contrast, applied live.",
  },
  {
    icon: <IconChart />,
    title: "Code you can paste",
    body: "TSX or JSX that imports @atomscraft/react, or the composition as JSON to reopen later.",
  },
];

/** The marquee repeats the list so the loop is seamless; it is decorative (the catalogue below is the real list). */
function ComponentMarquee({ names }: { names: string[] }) {
  return (
    <div className="studio-marquee" aria-hidden="true">
      <div className="studio-marquee__track">
        {[...names, ...names].map((name, i) => (
          <span key={`${name}-${i}`} className="studio-marquee__item">
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

export function LandingPage() {
  usePageTitle(
    "Compose interfaces with AtomCraft",
    "Build interfaces from real AtomCraft React components with live props, theming and code export — no guessing, no placeholder APIs.",
  );
  useHashFocus();
  useReveal();
  const components = catalogueComponents();
  const groups = groupByLevel(components);

  return (
    <>
      <SkipBar targets={SKIP} />
      <section id="hero" className="studio-hero" aria-labelledby="hero-heading">
        <div className="studio-hero__glow" aria-hidden="true" />
        <div className="studio-container studio-container--wide studio-hero__grid">
          <div className="studio-hero__lead">
            <Badge variant="outline" tone="primary">
              {registry.package.name} {registry.package.version} · {components.length} components
            </Badge>
            <Heading id="hero-heading" level={1} size="display-lg" data-section-heading="" tabIndex={-1}>
              Compose interfaces with <span className="studio-gradient-text">real components</span>.
            </Heading>
            <Text size="lg" tone="secondary">
              Pick any AtomCraft component, set its actual props, arrange them on a canvas, and export React code that
              imports the published package. No HTML to write, nothing re-created.
            </Text>
            <div className="studio-toolbar-row">
              <Button asChild size="lg">
                <NavLink to="/studio">Open the Studio</NavLink>
              </Button>
              <Button asChild size="lg" variant="outline" tone="neutral">
                <NavLink to="/explorer">Browse components</NavLink>
              </Button>
            </div>
            <InstallLine />
          </div>
          <div className="studio-hero__demo">
            <HeroPlayground />
          </div>
        </div>
        <ComponentMarquee names={components.map((c) => c.name)} />
      </section>

      <section
        className="studio-container studio-container--wide studio-stats"
        aria-label="The library in numbers"
        data-reveal=""
      >
        <Stat label="Components" value={String(components.length)} caption="read from the package types" />
        <Stat label="Icons" value={String(iconComponents().length)} caption="each one a component" />
        <Stat label="Colour themes" value={String(THEME_NAMES.length)} caption="plus light and dark" />
        <Stat label="Export formats" value={String(STUDIO_CONFIG.exportFormats.length)} caption="React code and JSON" />
      </section>

      <section id="templates" className="studio-section" aria-labelledby="templates-heading">
        <div className="studio-container studio-container--wide studio-landing-block" data-reveal="">
          <SectionHeading sectionId="templates" name="templates" level={2} size={2}>
            Start from a template
          </SectionHeading>
          <Text tone="secondary" className="studio-prose">
            Each template is a composition of library components. Open one, then change anything.
          </Text>
          <TemplateCarousel />
          <div className="studio-toolbar-row">
            <Button asChild variant="outline" tone="neutral">
              <NavLink to="/templates">Browse all templates</NavLink>
            </Button>
          </div>
        </div>
      </section>

      <section id="themes" className="studio-section" aria-labelledby="themes-heading">
        <div className="studio-container studio-container--wide studio-theme-callout" data-reveal="">
          <div className="studio-theme-callout__lead">
            <SectionHeading sectionId="themes" name="themes" level={2} size={2}>
              One provider, every visual axis
            </SectionHeading>
            <Text tone="secondary" className="studio-prose">
              Compare the package’s ten semantic colour presets, light and dark modes, density, shape and contrast on a
              complete interface. The selected configuration becomes a shareable URL and paste-ready provider code.
            </Text>
            <Button asChild>
              <NavLink to="/themes">Open Theme Lab</NavLink>
            </Button>
          </div>
          <div className="studio-theme-callout__presets" aria-label="Available colour presets">
            {THEME_NAMES.map((name) => (
              <span key={name} className="ac-root studio-theme-chip" data-ac-mode="light" data-ac-theme={name}>
                <span className="studio-theme-chip__dot" aria-hidden="true" />
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="studio-section" aria-labelledby="features-heading">
        <div className="studio-container studio-container--wide studio-landing-block" data-reveal="">
          <SectionHeading sectionId="features" name="features" level={2} size={2}>
            Built for developers who ship
          </SectionHeading>
          <div className="studio-bento">
            {FEATURES.map((feature) => (
              <Card key={feature.title} variant="outline" interactive className="studio-bento__card">
                <CardHeader>
                  <span className="studio-bento__icon" aria-hidden="true">
                    {feature.icon}
                  </span>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Text size="sm" tone="secondary">
                    {feature.body}
                  </Text>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="catalogue" className="studio-section" aria-labelledby="catalogue-heading">
        <div className="studio-container studio-container--wide studio-landing-block" data-reveal="">
          <SectionHeading sectionId="catalogue" name="the catalogue" level={2} size={2}>
            The whole catalogue, level by level
          </SectionHeading>
          <div className="studio-level-grid">
            {groups.map(({ level, components: list }) => (
              <NavLink key={level} to="/explorer" className="studio-level-card">
                <Text size="xs" tone="secondary">
                  {list.length} components
                </Text>
                <Text size="lg" weight="semibold">
                  {LEVEL_LABELS[level]}
                </Text>
                <Text size="sm" tone="secondary">
                  {LEVEL_BLURBS[level]}
                </Text>
                <Text size="xs" tone="tertiary">
                  {list
                    .slice(0, 6)
                    .map((c) => c.name)
                    .join(" · ")}
                  {list.length > 6 ? " …" : ""}
                </Text>
              </NavLink>
            ))}
          </div>
        </div>
      </section>

      <section className="studio-section" aria-labelledby="cta-heading">
        <div className="studio-container studio-container--wide">
          <div className="studio-cta" data-reveal="">
            <Heading id="cta-heading" level={2} size="2">
              Your next screen is a few clicks away.
            </Heading>
            <Text tone="secondary">
              Free to explore, compose and export. Sign in to save projects and use the AI assistant.
            </Text>
            <div className="studio-toolbar-row">
              <Button asChild size="lg">
                <NavLink to="/studio">Start composing</NavLink>
              </Button>
              <Button asChild size="lg" variant="ghost" tone="neutral">
                <NavLink to="/pricing">See plans</NavLink>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
