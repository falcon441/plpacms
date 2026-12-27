import { useState, type ReactNode } from "react";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { Input } from "@shared/components/ui/input";
import type { HistoryEntry, Message, Status } from "@shared/lib/types";
import { cn, formatDayYear, formatDayTime } from "@shared/lib/utils";

const DOT: Record<string, string> = {
  Late: "bg-destructive", Pending: "bg-[#8a9295]", "In progress": "bg-[#2f7690]", "Waiting for user": "bg-[#cf9a34]", "Waiting for you": "bg-[#cf9a34]",
  Resolved: "bg-success", Closed: "bg-success", "Marked fake": "bg-destructive", Active: "bg-success", Invited: "bg-[#cf9a34]", Off: "bg-[#8a9295]",
};

export function StatusTag({ status, late, forUser }: { status: Status | "Active" | "Invited" | "Off"; late?: boolean; forUser?: boolean }) {
  const text = late ? "Late" : forUser && status === "Waiting for user" ? "Waiting for you" : status;
  return (
    <span className={cn("whitespace-nowrap", late && "font-semibold text-destructive")}>
      <span aria-hidden className={cn("mr-2 inline-block size-[9px]", DOT[text])} />{text}
    </span>
  );
}

export function PageTitle({ title, sub, children, className }: { title: string; sub?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-3", className)}>
      <div className="grid gap-1.5"><h2>{title}</h2>{sub && <p className="text-muted-foreground">{sub}</p>}</div>
      {children && <div className="flex flex-wrap items-center gap-x-4 gap-y-3">{children}</div>}
    </div>
  );
}

export function Notice({ tone = "good", children }: { tone?: "good" | "bad"; children: ReactNode }) {
  return <p role={tone === "bad" ? "alert" : "status"} className={cn("border-l-4 bg-muted px-4 py-[11px]", tone === "good" ? "border-success" : "border-destructive")}>{children}</p>;
}

/** Something this person has to do now. */
export function Todo({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-sm border border-l-4 border-border border-l-destructive bg-card px-[22px] py-[18px]">
      <div className="grid gap-1.5"><h3>{title}</h3>{text && <p>{text}</p>}</div>
      <div className="flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

export function Steps({ items, className, wide }: { items: { label: ReactNode; body: ReactNode }[]; className?: string; wide?: boolean }) {
  return (
    <ol className={cn("grid", className)}>
      {items.map((s, i) => (
        <li key={i} className={cn("grid gap-x-7 gap-y-0.5 border-b border-inherit py-[13px]", wide ? "md:grid-cols-[130px_minmax(0,1fr)]" : "md:grid-cols-[170px_minmax(0,1fr)]")}>
          <b className="text-primary">{s.label}</b><div>{s.body}</div>
        </li>
      ))}
    </ol>
  );
}

export function History({ items, next }: { items: HistoryEntry[]; next?: string }) {
  const row = "grid gap-x-7 gap-y-0.5 py-[13px] md:grid-cols-[170px_minmax(0,1fr)]";
  return (
    <ol className="grid">
      {items.map((h, i) => (
        <li key={i} className={cn(row, "border-b border-border last:border-b-0")}>
          <time dateTime={h.at} className="text-muted-foreground">{formatDayTime(h.at)}</time>
          <div><b>{h.title}</b><br />{h.detail}</div>
        </li>
      ))}
      {next && <li className={row}><span className="text-muted-foreground">Next</span><div>{next}</div></li>}
    </ol>
  );
}

export function Facts({ items, columns }: { items: [string, ReactNode][]; columns?: boolean }) {
  return (
    <dl className={cn("grid", columns && "md:grid-cols-2 md:gap-x-14")}>
      {items.map(([k, v]) => (
        <div key={k} className={cn("grid grid-cols-[130px_minmax(0,1fr)] gap-3 border-b border-border py-2", !columns && "last:border-b-0")}>
          <dt className="text-muted-foreground">{k}</dt><dd className="wrap-anywhere">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Messages({ items, me }: { items: Message[]; me?: string }) {
  return (
    <ul className="grid">
      {items.map((m, i) => (
        <li key={i} className="border-b border-border py-3.5">
          <div className="flex justify-between gap-3 text-sm text-muted-foreground">
            <b className="text-foreground">{m.by}{m.by === me && " (you)"}</b><time dateTime={m.at}>{formatDayTime(m.at)}</time>
          </div>
          <p className="whitespace-pre-line wrap-anywhere">{m.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function SendBox({ label, button, onSend }: { label: string; button: string; onSend: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-4 flex gap-2.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim() || busy) return;
        setBusy(true);
        try { if (await onSend(text.trim())) setText(""); } finally { setBusy(false); }
      }}
    >
      <Input aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} required maxLength={2000} />
      <Button type="submit" disabled={busy}>{button}</Button>
    </form>
  );
}

export const complaintFacts = (c: { type: string; crossing: string; agency: string; happenedOn: string; filedAt: string; gdNumber: string | null; file: string | null }): [string, ReactNode][] => [
  ["Type", c.type], ["Crossing", c.crossing], ["Agency", c.agency], ["Happened on", formatDayYear(c.happenedOn)], ["Filed", formatDayTime(c.filedAt)],
  ["GD number", c.gdNumber ?? "Not given"], ["File", c.file ?? "None"],
];

export const Loading = () => <p role="status" className="text-muted-foreground">Loading…</p>;

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return <Card className="grid justify-items-start gap-4"><p role="alert">{message}</p><Button variant="outline" onClick={retry}>Try again</Button></Card>;
}
