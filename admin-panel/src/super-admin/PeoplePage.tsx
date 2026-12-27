import { Pencil, Plus, Search } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LoadError, Loading, Notice, PageTitle } from "@shared/components/content";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { Input } from "@shared/components/ui/input";
import { DataTable } from "@shared/components/ui/table";
import { useQuery } from "@shared/lib/api";
import type { Activity, Staff } from "@shared/lib/types";
import { formatDayTime } from "@shared/lib/utils";
import { Badge, Person } from "@/components/bits";
import { useAdminLists } from "@/lib/admin-lists";
import { useStaff } from "@/lib/session";
import { UserDialog } from "./UserDialogs";

export function PeoplePage() {
  const me = useStaff();
  const { data, error, reload } = useAdminLists().people;
  const activity = useQuery<Activity[]>(me.scope === "admin" ? "/staff/activity" : null);
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [said, setSaid] = useState("");
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!data) return <Loading />;

  const close = () => setParams({});
  const saved = async (message: string) => { await reload(); await activity.reload(); setSaid(message); close(); };
  const editing = data.find((s) => s.id === params.get("edit"));
  const desk = (s: Staff) => (s.scope === "crossing" ? `${s.agency}, ${s.crossing}` : "—");
  const lastSignIn = (s: Staff) => { const at = activity.data?.find((a) => a.by === s.id && a.kind === "Login")?.at; return at ? formatDayTime(at) : "Never"; };
  const words = q.trim().toLowerCase();
  const shown = data.filter((s) => [s.name, s.email, s.role, desk(s)].join(" ").toLowerCase().includes(words));
  // Nobody edits their own login, and only the super admin touches another super admin.
  const mayEdit = (s: Staff) => s.id !== me.id && (s.scope !== "admin" || me.scope === "admin");

  return (
    <>
      <PageTitle title="Users" sub="Who can sign in, and as what.">
        <Button onClick={() => setParams({ new: "1" })}><Plus size={15} className="mr-1.5" />Add user</Button>
      </PageTitle>
      {said && <Notice>{said}</Notice>}
      <Card className="grid gap-3 md:px-4 md:py-4">
        <div className="relative max-w-xs">
          <Search size={15} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search users" type="search" placeholder="Search users…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <DataTable columns={["User", "Email", "Role", "Agency and crossing", ...(me.scope === "admin" ? ["Last sign-in"] : []), "Status", ""]} empty="Nothing matches your search." rows={shown.map((s) => ({
          key: s.id,
          cells: [
            <Person key="u" name={s.name} sub={s.title || s.role} />,
            <span key="e" className="font-mono text-[12px] wrap-anywhere">{s.email}</span>,
            <span key="r">{s.role}{s.own && <span className="block text-[12px] text-muted-foreground">own permissions</span>}</span>, desk(s), ...(me.scope === "admin" ? [<span key="l" className="whitespace-nowrap text-muted-foreground">{lastSignIn(s)}</span>] : []),
            <Badge key="s" tone={s.login === "Off" ? "grey" : "green"}>{s.login === "Off" ? "Off" : "Active"}</Badge>,
            <div key="a" className="flex justify-end">
              {mayEdit(s) && <Button variant="ghost" size="icon" aria-label={`Edit ${s.name}`} title="Edit" onClick={() => setParams({ edit: s.id })}><Pencil size={15} /></Button>}
            </div>,
          ],
        }))} />
      </Card>
      {params.has("new") && <UserDialog agency={params.get("agency") ?? ""} crossing={params.get("crossing") ?? ""} onClose={close} onSaved={saved} />}
      {editing && mayEdit(editing) && <UserDialog key={editing.id} user={editing} onClose={close} onSaved={saved} />}
    </>
  );
}
