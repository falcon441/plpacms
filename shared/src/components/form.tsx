import { useId, useState, type ReactNode } from "react";
import { Checkbox } from "@shared/components/ui/checkbox";
import { Label } from "@shared/components/ui/label";
import { cn } from "@shared/lib/utils";

/** Label, hint, control and error, joined up for screen readers. */
export function Field({ label, hint, error, small, className, children }: {
  label: string; hint?: string; error?: string; small?: boolean; className?: string;
  children: (a: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
}) {
  const id = useId();
  const by = [hint && id + "-h", error && id + "-e"].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("grid content-start gap-[5px]", className)}>
      <Label htmlFor={id} className={cn(small && "text-sm")}>{label}</Label>
      {hint && <p id={id + "-h"} className="text-sm text-muted-foreground">{hint}</p>}
      {children({ id, "aria-describedby": by, "aria-invalid": error ? true : undefined })}
      {error && <FormError id={id + "-e"}>{error}</FormError>}
    </div>
  );
}

export const FormError = ({ children, id }: { children?: ReactNode; id?: string }) =>
  children ? <p id={id} role="alert" className="font-semibold text-destructive">{children}</p> : null;

export const TwoColumns = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("grid gap-5 md:grid-cols-2", className)}>{children}</div>
);

/**
 * Stand-in for the real check. Replace the inside with Cloudflare Turnstile and
 * pass its token up; the backend must verify the token with Cloudflare.
 */
export function Captcha({ onChange }: { onChange: (token: string) => void }) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Checkbox id={id} onCheckedChange={(v) => onChange(v === true ? "test-token" : "")} />
      <Label htmlFor={id} className="font-normal">I am not a robot</Label>
    </div>
  );
}

const MAX_MB = 5;

/** One photo or document. Checked here for the person's sake, and again on the server. */
export function FilePicker({ label, accept = "image/*", button = "Choose photo", none = "No photo yet", onPick, error }: {
  label: string; accept?: string; button?: string; none?: string; error?: string; onPick: (file: File | null) => void;
}) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState("");
  return (
    <Field label={label} error={problem || error}>
      {(a) => (
        <label className="flex min-h-[46px] items-center gap-3 overflow-hidden rounded-sm border border-input bg-background pr-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
          <input
            {...a} type="file" accept={accept} className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              const bad = f && f.size > MAX_MB * 1024 * 1024 ? `Choose a file under ${MAX_MB} MB.` : "";
              setProblem(bad);
              setName(f && !bad ? f.name : "");
              onPick(bad ? null : f);
            }}
          />
          <span aria-hidden className="flex self-stretch items-center whitespace-nowrap border-r border-input bg-muted px-3.5 font-semibold">{button}</span>
          <span className={cn("truncate text-sm", name ? "text-foreground" : "text-muted-foreground")}>{name || none}</span>
        </label>
      )}
    </Field>
  );
}
