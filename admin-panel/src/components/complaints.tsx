import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { complaintFacts, Facts, History, LoadError, Loading, Messages, PageTitle, SendBox, StatusTag } from "@shared/components/content";
import { Field, FormError } from "@shared/components/form";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { Input } from "@shared/components/ui/input";
import { SelectField } from "@shared/components/select-field";
import { DataTable } from "@shared/components/ui/table";
import { api, useAction, useQuery } from "@shared/lib/api";
import { STATUSES, type StaffComplaint } from "@shared/lib/types";
import { formatDay } from "@shared/lib/utils";
import { useComplaints } from "@/lib/complaints";
import { can } from "@/lib/panels";
import { useStaff } from "@/lib/session";

export const IdLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Button asChild variant="link" size="none" className="whitespace-nowrap"><Link to={to}>{children}</Link></Button>
);
export const BackLink = ({ to, children }: { to: string; children: ReactNode }) => <div><Button asChild variant="link"><Link to={to}>{children}</Link></Button></div>;
export const Holder = ({ c }: { c: StaffComplaint }) => (c.holder ? <>{c.holder}</> : <span className="font-semibold text-destructive">No officer yet</span>);

/** Search and filters over every complaint. Used by the director's office and the super admin. */
export function ComplaintList({ base, sub, sort }: { base: string; sub: (shown: number, all: number) => string; sort?: (a: StaffComplaint, b: StaffComplaint) => number }) {
  const agencies = useQuery<string[]>("/agencies");
  const { items, error, reload } = useComplaints();
  const [f, setF] = useState({ q: "", crossing: "", agency: "", status: "" });
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!items) return <Loading />;

  const q = f.q.trim().toLowerCase();
  const shown = items.filter((c) =>
    (!f.crossing || c.crossing === f.crossing) && (!f.agency || c.agency === f.agency) && (!f.status || (c.late ? "Late" : c.status) === f.status) &&
    (!q || [c.id, c.text, c.from, c.holder].join(" ").toLowerCase().includes(q)));
  if (sort) shown.sort(sort);

  const pick = (key: "crossing" | "agency" | "status", label: string, options: readonly string[]) => (
    <Field label={label} small>{(a) => <SelectField {...a} options={options} empty="All" value={f[key]} onValueChange={(v) => setF({ ...f, [key]: v })} />}</Field>
  );
  return (
    <>
      <PageTitle title="Complaints" sub={sub(shown.length, items.length)} />
      <div className="grid items-end gap-3.5 md:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
        <Field label="Search" small>{(a) => <Input {...a} type="search" placeholder="ID, name or words" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />}</Field>
        {pick("crossing", "Crossing", [...new Set(items.map((c) => c.crossing))].sort())}
        {pick("agency", "Agency", agencies.data ?? [])}
        {pick("status", "Status", ["Late", ...STATUSES])}
      </div>
      <Card>
        <DataTable columns={["ID", "Complaint", "From", "Where", "With", "Filed", "Status"]} empty="Nothing matches your search." rows={shown.map((c) => ({
          key: c.id,
          cells: [<IdLink key="i" to={`${base}/complaints/${c.id}`}>{c.id}</IdLink>, <span key="t" className="line-clamp-2">{c.text}</span>, c.from, `${c.agency}, ${c.crossing}`, <Holder key="h" c={c} />, <span key="d" className="whitespace-nowrap">{formatDay(c.filedAt)}</span>, <StatusTag key="s" status={c.status} late={c.late} />],
        }))} />
      </Card>
    </>
  );
}

/** Loads one complaint and keeps the side bar in step after each change. */
export function useComplaint(id: string | undefined) {
  const query = useQuery<StaffComplaint>(`/staff/complaints/${id}`);
  const list = useComplaints();
  const action = useAction();
  const post = (path: string, body: object) => action.run(async () => {
    query.setData(await api<StaffComplaint>(`/staff/complaints/${id}/${path}`, body));
    void list.reload();
  });
  return { ...query, post, busy: action.busy, problem: action.error?.message };
}

export const nextForStaff = (c: StaffComplaint) =>
  !c.open ? undefined
  : c.status === "Resolved" ? "The user confirms, or reopens it."
  : c.status === "Waiting for user" ? "The user sends the paper. The 3 days are paused."
  : c.withDirector ? "The Managing Director’s office decides."
  : c.timeLeft === "Replied" ? "The officer and the user are writing to each other."
  : "The officer replies within 3 days. If not, it goes to the Managing Director.";

export const Details = ({ c, extra }: { c: StaffComplaint; extra: [string, ReactNode][] }) => (
  <section className="grid content-start gap-3.5 rounded-md border border-card-border bg-muted px-[22px] py-5"><h3>Details</h3><Facts items={[...complaintFacts(c), ...extra]} /></section>
);
export const TwoPane = ({ main, side }: { main: ReactNode; side: ReactNode }) => (
  <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6"><div className="grid gap-5">{main}</div>{side}</div>
);
export const WhatTheyWrote = ({ c }: { c: StaffComplaint }) => <Card className="grid gap-1.5"><h3>What the user wrote</h3><p className="whitespace-pre-line wrap-anywhere">{c.text}</p></Card>;
export const Reached = ({ c }: { c: StaffComplaint }) => <Card className="grid gap-5"><h3>Where it has reached</h3><History items={c.history} next={nextForStaff(c)} /></Card>;

export function StaffComments({ c, as, onPost }: { c: StaffComplaint; as?: string; onPost: (text: string) => Promise<boolean> }) {
  const me = useStaff();
  return (
    <Card className="grid gap-5">
      <div className="grid gap-1.5"><h3>Staff comments</h3><p className="text-sm text-muted-foreground">Only staff can read these. The user cannot.</p></div>
      {c.notes.length ? <Messages items={c.notes} /> : <p className="text-muted-foreground">No comments yet.</p>}
      {can(me, "comment") && <div>{as && <p className="text-sm text-muted-foreground">You post as {as}.</p>}<SendBox label="Add a comment" button="Post" onSend={onPost} /></div>}
    </Card>
  );
}
export const Problem = ({ children }: { children?: string }) => <FormError>{children}</FormError>;
