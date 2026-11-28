import { useEffect, useState } from "react";
import { Field, Input, NumberInput, SegmentedControl, Select, Switch, Textarea } from "@atomscraft/react";
import type { PropValue, RegistryProp } from "@atomcraft-studio/shared";

export interface ControlFieldProps {
  prop: RegistryProp;
  /** The current value in the composition, or undefined when the prop is not set. */
  value: PropValue | undefined;
  /** Called with the new value, or undefined to clear the prop and fall back to the library default. */
  onChange: (value: PropValue | undefined) => void;
  /** Prefix that makes element ids unique when several panels render the same prop. */
  idPrefix?: string;
}

const DEFAULT_OPTION = "__default__";
/** More options than this read better as a select in a narrow inspector. */
const SEGMENTED_MAX = 3;

const JSON_KINDS = new Set(["array", "object", "json"]);

/** JSON text for the editor of array, object and any-JSON props. */
const toJson = (value: PropValue | undefined): string => (value === undefined ? "" : JSON.stringify(value, null, 2));

function JsonControl({ prop, value, onChange }: ControlFieldProps) {
  const [text, setText] = useState(toJson(value));
  const [error, setError] = useState<string | null>(null);

  // Follow outside changes (reset, undo) without fighting the user's typing.
  useEffect(() => {
    setText(toJson(value));
    setError(null);
  }, [value]);

  const commit = () => {
    if (text.trim() === "") {
      onChange(undefined);
      setError(null);
      return;
    }
    try {
      onChange(JSON.parse(text) as PropValue);
      setError(null);
    } catch {
      setError("Not valid JSON. The preview keeps the last valid value.");
    }
  };

  return (
    <Field label={prop.name} description={prop.type} error={error ?? undefined}>
      <Textarea
        className="studio-mono"
        rows={Math.min(8, Math.max(3, text.split("\n").length))}
        value={text}
        invalid={error !== null}
        spellCheck={false}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
      />
    </Field>
  );
}

/**
 * One control per prop, chosen from the prop's type: segmented or select for
 * unions, a switch for booleans, inputs for text and numbers, JSON for data.
 */
export function ControlField(props: ControlFieldProps) {
  const { prop, value, onChange } = props;
  const label = prop.required ? `${prop.name} (required)` : prop.name;
  // Show the author's description only: the raw type name (ButtonSize, Tone) is noise next to the options.
  const description = prop.description ?? (prop.kind === "enum" ? undefined : prop.type);

  if (JSON_KINDS.has(prop.kind)) return <JsonControl {...props} />;

  if (prop.kind === "boolean") {
    return (
      <Field label={label} description={description} layout="inline">
        <Switch checked={value === true} onCheckedChange={(checked) => onChange(checked)} tone="primary" />
      </Field>
    );
  }

  if (prop.kind === "enum") {
    const options = (prop.options ?? []).map((option) => ({ value: String(option), label: String(option) }));
    const decode = (raw: string): PropValue | undefined =>
      raw === DEFAULT_OPTION ? undefined : (prop.options ?? []).find((o) => String(o) === raw);
    const current = value === undefined ? DEFAULT_OPTION : String(value);
    if (options.length <= SEGMENTED_MAX) {
      return (
        <Field label={label} description={description}>
          <SegmentedControl
            label={prop.name}
            options={[{ value: DEFAULT_OPTION, label: "default" }, ...options]}
            value={current}
            onValueChange={(raw) => onChange(decode(raw))}
          />
        </Field>
      );
    }
    return (
      <Field label={label} description={description}>
        <Select value={current} onChange={(event) => onChange(decode(event.target.value))}>
          <option value={DEFAULT_OPTION}>default</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
    );
  }

  if (prop.kind === "number") {
    return (
      <Field label={label} description={description}>
        <NumberInput
          decreaseLabel={`Decrease ${prop.name}`}
          increaseLabel={`Increase ${prop.name}`}
          value={typeof value === "number" ? value : undefined}
          onValueChange={(next) => onChange(next === null ? undefined : next)}
        />
      </Field>
    );
  }

  // string, node (text), date (ISO string)
  const listId = prop.suggestions?.length ? `${props.idPrefix ?? "ctl"}-${prop.name}-options` : undefined;
  return (
    <>
      <Field label={label} description={prop.kind === "date" ? "ISO date, e.g. 2026-03-12T10:00:00.000Z" : description}>
        <Input
          value={typeof value === "string" ? value : typeof value === "number" ? String(value) : ""}
          onChange={(event) => onChange(event.target.value === "" && !prop.required ? undefined : event.target.value)}
          {...(listId ? { list: listId } : {})}
        />
      </Field>
      {listId ? (
        <datalist id={listId}>
          {prop.suggestions?.map((s) => (
            <option key={String(s)} value={String(s)} />
          ))}
        </datalist>
      ) : null}
    </>
  );
}
