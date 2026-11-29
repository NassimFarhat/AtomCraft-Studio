import { useState } from "react";
import { Button, Card, CardContent, Code, Field, SegmentedControl, SelectMenu, Switch, Text } from "@atomscraft/react";
import { registry } from "@/registry";

const button = registry.byName.get("Button");
const optionsOf = (prop: string): string[] => (button?.props.find((p) => p.name === prop)?.options ?? []).map(String);

type Variant = "solid" | "soft" | "outline" | "ghost" | "link";
type Tone = "primary" | "neutral" | "success" | "warning" | "danger" | "info";
type Size = "xs" | "sm" | "md" | "lg";

/** A tiny live playground on the landing page: real Button props, real rendering, real code. */
export function HeroPlayground() {
  const [variant, setVariant] = useState<Variant>("solid");
  const [tone, setTone] = useState<Tone>("primary");
  const [size, setSize] = useState<Size>("md");
  const [loading, setLoading] = useState(false);
  const code = `<Button variant="${variant}" tone="${tone}" size="${size}"${loading ? " loading" : ""}>Ship it</Button>`;

  return (
    <Card variant="elevated" className="studio-hero-demo">
      <CardContent>
        <div className="studio-hero-demo__stage">
          <Button variant={variant} tone={tone} size={size} loading={loading}>
            Ship it
          </Button>
        </div>
        <div className="studio-hero-demo__controls">
          <Field label="variant">
            <SelectMenu
              value={variant}
              options={optionsOf("variant").map((value) => ({ value, label: value }))}
              onValueChange={(value) => value && setVariant(value as Variant)}
            />
          </Field>
          <Field label="tone">
            <SelectMenu
              value={tone}
              options={optionsOf("tone").map((value) => ({ value, label: value }))}
              onValueChange={(value) => value && setTone(value as Tone)}
            />
          </Field>
          <Field label="size">
            <SegmentedControl
              label="size"
              options={optionsOf("size").map((value) => ({ value, label: value }))}
              value={size}
              onValueChange={(value) => setSize(value as Size)}
            />
          </Field>
          <Field label="loading" layout="inline">
            <Switch checked={loading} onCheckedChange={setLoading} />
          </Field>
        </div>
        <Text size="xs" tone="secondary">
          Generated code
        </Text>
        <Code className="studio-hero-demo__code">{code}</Code>
      </CardContent>
    </Card>
  );
}
