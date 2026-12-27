import { Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { LoadError, Loading, Notice, PageTitle } from "@shared/components/content";
import { Field, FormError } from "@shared/components/form";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { Input } from "@shared/components/ui/input";
import { SelectField } from "@shared/components/select-field";
import { DataTable } from "@shared/components/ui/table";
import { api, useAction, useQuery } from "@shared/lib/api";
import type { Crossing } from "@shared/lib/types";
import { cn } from "@shared/lib/utils";
import { useAdminLists } from "@/lib/admin-lists";
import { useComplaints } from "@/lib/complaints";
import { newLoginUrl } from "./urls";

const PROVINCES = ["Azad Kashmir", "Balochistan", "Gilgit-Baltistan", "Khyber Pakhtunkhwa", "Punjab", "Sindh"];
const NEIGHBOURS = ["Afghanistan", "China", "India", "Iran"];

export function CrossingsPage() {
  const { crossings, people } = useAdminLists();
  const { items } = useComplaints();
  const [said, setSaid] = useState("");
  const [tab, setTab] = useState<"Agencies" | "Crossings">("Agencies");
  const { busy, error, run } = useAction();
  const agencies = useQuery<string[]>("/agencies");

  const failed = crossings.error ?? people.error;
  if (failed) return <LoadError message={failed.message} retry={() => { void crossings.reload(); void people.reload(); }} />;
  if (!crossings.data || !people.data || !items || !agencies.data) return <Loading />;

  const officer = (crossing: string, agency: string) => people.data!.find((s) => s.scope === "crossing" && s.crossing === crossing && s.agency === agency && s.login !== "Off");
  const openAt = (crossing: string, agency: string) => items.filter((c) => c.open && c.crossing === crossing && c.agency === agency).length;
  const empty = crossings.data.flatMap((c) => agencies.data!.filter((a) => !officer(c.name, a)).map((a) => openAt(c.name, a)));
  const waiting = empty.reduce((a, b) => a + b, 0);
  const of = (field: string) => (error?.field === field ? error.message : undefined);
  const lists = { Agencies: agencies.data, Crossings: crossings.data.map((c) => c.name) };

  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget, f = Object.fromEntries(new FormData(el));
    void run(async () => {
      if (tab === "Agencies") agencies.setData(await api<string[]>("/staff/agencies", f));
      else crossings.setData(await api<Crossing[]>("/staff/crossings", f));
      setSaid(`${f.name} added. It is now in the complaint form.`);
      el.reset();
    });
  };
  const remove = (name: string) => confirm(`Remove ${name}?`) && run(async () => {
    if (tab === "Agencies") agencies.setData(await api<string[]>("/staff/agencies/remove", { name }));
    else crossings.setData(await api<Crossing[]>("/staff/crossings/remove", { name }));
    setSaid(`${name} removed.`);
  });

  return (
    <>
      <PageTitle title="Crossings and agencies" sub={empty.length ? `${empty.length} desks have no officer yet.${waiting ? ` ${waiting} open ${waiting === 1 ? "complaint is" : "complaints are"} waiting there.` : ""}` : "Every desk has an officer."} />
      {said && <Notice>{said}</Notice>}
      <div className="grid items-start gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
        <Card className="grid gap-1 p-2 md:p-2">
          {(Object.keys(lists) as (keyof typeof lists)[]).map((name) => (
            <Button key={name} variant="ghost" aria-pressed={tab === name} onClick={() => { setTab(name); setSaid(""); }} className={cn("justify-between font-normal text-foreground", tab === name && "bg-muted font-medium")}>
              {name}<span className="text-[12px] text-muted-foreground">{lists[name].length}</span>
            </Button>
          ))}
        </Card>
        <Card className="grid gap-4">
          <div><h3>{tab}</h3><p className="text-muted-foreground">People pick from this list when they file a complaint.</p></div>
          <form key={tab} onSubmit={add} className="flex flex-wrap items-end gap-2.5">
            <Field label={tab === "Agencies" ? "New agency" : "New crossing"} className="min-w-56 flex-1" error={of("name") ?? of("agency")}>{(a) => <Input {...a} name="name" required />}</Field>
            {tab === "Crossings" && <Field label="Province" className="w-52" error={of("province")}>{(a) => <SelectField {...a} name="province" options={PROVINCES} empty="Choose" required />}</Field>}
            {tab === "Crossings" && <Field label="Border with" className="w-44" error={of("neighbour")}>{(a) => <SelectField {...a} name="neighbour" options={NEIGHBOURS} empty="Choose" required />}</Field>}
            <Button type="submit" disabled={busy}><Plus size={15} className="mr-1.5" />Add</Button>
          </form>
          {error && !error.field && <FormError>{error.message}</FormError>}
          <ul className="flex flex-wrap gap-2">
            {lists[tab].map((name) => (
              <li key={name} className="flex items-center gap-1 rounded-sm border border-card-border py-0.5 pr-1 pl-3">
                {name}<Button variant="ghost" size="icon" className="size-6" aria-label={`Remove ${name}`} onClick={() => remove(name)}><X size={13} /></Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card className="grid gap-3">
        <h3>Who answers where</h3>
        <DataTable columns={["Crossing", "Province", "Border with", ...agencies.data.map((a) => `${a} officer`)]} rows={crossings.data.map((c) => ({
          key: c.name,
          cells: [<b key="n">{c.name}</b>, c.province, c.neighbour, ...agencies.data!.map((a) => {
            const o = officer(c.name, a), n = openAt(c.name, a);
            return (
              <div key={a}>
                {o ? o.name : <Button asChild variant="link" size="none"><Link to={newLoginUrl(a, c.name)}>Add officer</Link></Button>}
                {n > 0 && <span className={cn("block text-sm", o ? "text-muted-foreground" : "font-semibold text-destructive")}>{n} open</span>}
              </div>
            );
          })],
        }))} />
      </Card>
    </>
  );
}
