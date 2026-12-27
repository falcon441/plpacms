import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageTitle, StatusTag, Todo } from "@shared/components/content";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { DataTable } from "@shared/components/ui/table";
import { api, useAction } from "@shared/lib/api";
import type { Complaint } from "@shared/lib/types";
import { formatDayTime } from "@shared/lib/utils";

export const TitleCard = (p: { title: string; sub?: ReactNode; children?: ReactNode }) => <Card className="md:py-5"><PageTitle {...p} /></Card>;

export const ComplaintTable = ({ items }: { items: Complaint[] }) => (
  <Card>
    <DataTable columns={["ID", "Complaint", "Where", "Filed", "Status"]} empty="You have not filed a complaint yet." rows={items.map((c) => ({
      key: c.id,
      cells: [<Button key="i" asChild variant="link" size="none" className="whitespace-nowrap"><Link to={`/complaints/${c.id}`}>{c.id}</Link></Button>, <span key="t" className="line-clamp-2">{c.text}</span>, `${c.agency}, ${c.crossing}`, formatDayTime(c.filedAt), <StatusTag key="s" status={c.status} forUser />],
    }))} />
  </Card>
);

export const nextForUser = (c: Complaint) =>
  !c.open ? undefined
  : c.status === "Resolved" ? "You confirm it is fixed, or reopen it."
  : c.status === "Waiting for user" ? "Send the paper. The officer continues once you do."
  : c.withDirector ? "The Managing Director’s office looks into it."
  : "The officer replies to you.";

/** What the person has to do now: send a paper, or say whether it is fixed. */
export function YourTurn({ c, onChange }: { c: Complaint; onChange: (c: Complaint) => void }) {
  const { busy, error, run } = useAction();
  const post = (path: string, body: object) => run(async () => onChange(await api<Complaint>(`/complaints/${c.id}/${path}`, body)));
  const problem = error && <p role="alert" className="w-full font-semibold text-destructive">{error.message}</p>;

  if (c.status === "Waiting for user") return (
    <Todo title={`${c.holder.charAt(0).toUpperCase()}${c.holder.slice(1)} needs a paper from you`} text={c.messages.at(-1)?.text}>
      {problem}
      <Button asChild><label className="has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
        <input type="file" className="sr-only" accept="image/*,application/pdf" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void post("document", { file: f.name }); }} />
        Add file
      </label></Button>
    </Todo>
  );
  if (c.status === "Resolved") return (
    <Todo title="The officer says this is fixed. Is it?">
      {problem}
      <Button disabled={busy} onClick={() => post("confirm", { fixed: true })}>Yes, close it</Button>
      <Button disabled={busy} variant="outline" onClick={() => post("confirm", { fixed: false })}>No, reopen it</Button>
    </Todo>
  );
  return null;
}
