import { useEffect, useState } from "react";

/** A short message that slides in at the top right and leaves by itself. */
export function Toast({ title, body }: { title: string; body: string }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setOpen(false), 8000);
    return () => clearTimeout(timer);
  }, []);
  if (!open) return null;
  return (
    <div role="status" className="toast-in fixed top-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] items-start gap-3 rounded-md border border-l-4 border-border border-l-success bg-background p-4 shadow-[0_10px_28px_#22272a33]">
      <div className="grid gap-1">
        <strong className="text-success"><span aria-hidden>✓ </span>{title}</strong>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
      <button type="button" aria-label="Close" className="ml-auto cursor-pointer text-xl leading-none text-muted-foreground" onClick={() => setOpen(false)}>×</button>
    </div>
  );
}
