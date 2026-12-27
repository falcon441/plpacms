import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { cn } from "@shared/lib/utils";

export const controlClass =
  "w-full min-h-[var(--control-h,46px)] rounded-sm border border-input bg-background px-3 py-[var(--control-y,9px)] text-base placeholder:text-muted-foreground focus-visible:outline-none aria-invalid:border-destructive";

/** A password box gets an eye button to show or hide what was typed. */
export function Input({ className, type, ...props }: ComponentProps<"input">) {
  const [shown, setShown] = useState(false);
  const password = type === "password";
  const input = <input type={password && shown ? "text" : type} className={cn(controlClass, "read-only:bg-muted", password && "pr-12", className)} {...props} />;
  if (!password) return input;
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      {input}
      <Button variant="ghost" size="icon" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)} className="absolute top-1 right-1">
        <Icon className="size-5" aria-hidden />
      </Button>
    </div>
  );
}
