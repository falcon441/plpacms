import type { ComponentProps } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@shared/components/ui/select";

interface Props extends Omit<ComponentProps<typeof SelectTrigger>, "value" | "defaultValue" | "onChange"> {
  options: readonly string[];
  /** Text of the empty first choice. */
  empty?: string;
  name?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/** A shadcn select cannot hold an empty value, so "All" gets this one inside the list. */
const NONE = "__none__";

export function SelectField({ options, empty, name, required, value, defaultValue, onValueChange, ...trigger }: Props) {
  // A filter goes back to its empty choice. A form field only shows it as a placeholder.
  const filter = value !== undefined;
  return (
    <Select name={name} required={required} value={filter ? value || NONE : undefined} defaultValue={defaultValue || (empty === undefined ? options[0] : undefined)}
      onValueChange={(v) => onValueChange?.(v === NONE ? "" : v)}>
      <SelectTrigger {...trigger} className="w-full bg-background text-base data-[size=default]:h-[var(--control-h,46px)]"><SelectValue placeholder={empty} /></SelectTrigger>
      <SelectContent position="popper">
        {filter && empty !== undefined && <SelectItem value={NONE}>{empty}</SelectItem>}
        {options.map((o) => <SelectItem key={o} value={o} className="min-h-10 text-base">{o}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
