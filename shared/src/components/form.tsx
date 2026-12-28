import { useId, useState, type ReactNode, useEffect, useRef } from "react";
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

const SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";
const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
type Turnstile = { render: (el: HTMLElement, options: object) => string; remove: (id: string) => void };
const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

/** Cloudflare Turnstile. The token goes up; the backend must verify it with Cloudflare. */
function TurnstileBox({ onChange }: { onChange: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const send = useRef(onChange);
  send.current = onChange;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let widget: string | undefined, gone = false;
    const draw = () => {
      if (gone || widget || !box.current || !turnstile()) return;
      widget = turnstile()!.render(box.current, {
        sitekey: SITE_KEY,
        callback: (token: string) => send.current(token),
        "expired-callback": () => send.current(""),
        "error-callback": () => send.current(""),
      });
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
    if (!script) {
      script = Object.assign(document.createElement("script"), { src: TURNSTILE_SRC, async: true });
      document.head.append(script);
    }
    const fail = () => { script.remove(); setFailed(true); };
    script.addEventListener("load", draw);
    script.addEventListener("error", fail);
    draw();
    return () => {
      gone = true;
      script.removeEventListener("load", draw);
      script.removeEventListener("error", fail);
      if (widget) turnstile()?.remove(widget);
      send.current("");
    };
  }, []);
  return failed ? <FormError>The robot check did not load. Check your connection and reload the page.</FormError> : <div ref={box} className="min-h-[65px]" />;
}

/** A plain tick box stands in while no Turnstile site key is set. To reset either one, give it a new `key`. */
export function Captcha(props: { onChange: (token: string) => void }) {
  return SITE_KEY ? <TurnstileBox {...props} /> : <TickBox {...props} />;
}

function TickBox({ onChange }: { onChange: (token: string) => void }) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Checkbox id={id} onCheckedChange={(v) => onChange(v === true ? "test-token" : "")} />
      <Label htmlFor={id} className="font-normal">I am not a robot</Label>
    </div>
  );
}

const MAX_MB = 5;

/** A phone photo is often larger than the server takes, so it is made smaller here first. */
async function shrunk(file: File, maxBytes: number): Promise<File> {
  if (file.size <= maxBytes || !/^image\/(jpeg|png)$/.test(file.type)) return file;
  try {
    const photo = await createImageBitmap(file); // Turned the right way up, as the camera noted.
    const scale = Math.min(1, 2000 / Math.max(photo.width, photo.height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(photo.width * scale), height: Math.round(photo.height * scale) });
    canvas.getContext("2d")!.drawImage(photo, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // Not readable as a picture: the size message below, or the server, says what is wrong.
  }
}

/** One photo or document. Checked here for the person's sake, and again on the server. */
export function FilePicker({ label, accept = "image/*", button = "Choose photo", none = "No photo yet", maxMb = MAX_MB, onPick, error }: {
  label: string; accept?: string; button?: string; none?: string; maxMb?: number; error?: string; onPick: (file: File | null) => void;
}) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState("");
  return (
    <Field label={label} error={problem || error}>
      {(a) => (
        <label className="flex min-h-[46px] items-center gap-3 overflow-hidden rounded-sm border border-input bg-background pr-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
          <input
            {...a} type="file" accept={accept} className="sr-only"
            onChange={async (e) => {
              const picked = e.target.files?.[0];
              onPick(null); // Nothing is chosen until the new file is ready.
              const f = picked ? await shrunk(picked, maxMb * 1024 * 1024) : null;
              const bad = f && f.size > maxMb * 1024 * 1024 ? `Choose a file under ${maxMb} MB.` : "";
              setProblem(bad);
              setName(f && !bad ? f.name : "");
              onPick(bad ? null : f);
            }}
          />
          <span aria-hidden className="flex shrink-0 self-stretch items-center whitespace-nowrap border-r border-input bg-muted px-3.5 font-semibold">{button}</span>
          <span className={cn("min-w-0 truncate text-sm", name ? "text-foreground" : "text-muted-foreground")}>{name || none}</span>
        </label>
      )}
    </Field>
  );
}
