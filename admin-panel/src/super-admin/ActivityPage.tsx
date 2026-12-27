import { Search } from "lucide-react";
import { useState } from "react";
import { LoadError, Loading, PageTitle } from "@shared/components/content";
import { SelectField } from "@shared/components/select-field";
import { Card } from "@shared/components/ui/card";
import { Input } from "@shared/components/ui/input";
import { DataTable } from "@shared/components/ui/table";
import { useQuery } from "@shared/lib/api";
import type { Activity, ActivityKind } from "@shared/lib/types";
import { cn, formatDayTime } from "@shared/lib/utils";
import { Avatar, Badge, Person, type Tone } from "@/components/bits";
import { useAdminLists } from "@/lib/admin-lists";

const TONE: Record<ActivityKind, Tone> = { Login: "green", Logout: "grey", User: "blue", Role: "violet", Password: "amber", Settings: "amber", Complaint: "blue" };
const DAY = 86400000;

function ago(at: string) {
  const hours = (Date.now() - Date.parse(at)) / 3600000;
  return hours < 1 ? "less than 1 h ago" : hours < 24 ? `${Math.floor(hours)} h ago` : `${Math.floor(hours / 24)} d ago`;
}

export function ActivityPage() {
  const { data, error, reload } = useQuery<Activity[]>("/staff/activity");
  const { people } = useAdminLists();
  const [q, setQ] = useState("");
  const [user, setUser] = useState("");
  const [kind, setKind] = useState("");
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!data || !people.data) return <Loading />;

  const staff = people.data;
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? id;
  const today = data.filter((a) => Date.now() - Date.parse(a.at) < DAY);
  const stats: [string, number, string?][] = [
    ["Events (24 h)", today.length],
    ["Active users (24 h)", new Set(today.map((a) => a.by)).size, `of ${staff.length} accounts`],
    ["Sign-ins (24 h)", today.filter((a) => a.kind === "Login").length],
    ["Admin changes (24 h)", today.filter((a) => ["User", "Role", "Password", "Settings"].includes(a.kind)).length],
  ];
  const words = q.trim().toLowerCase();
  const shown = data.filter((a) => (!user || nameOf(a.by) === user) && (!kind || a.kind === kind) && `${nameOf(a.by)} ${a.details}`.toLowerCase().includes(words));
  const latest = staff.map((s) => ({ s, mine: data.filter((a) => a.by === s.id) })).sort((a, b) => (b.mine[0]?.at ?? "").localeCompare(a.mine[0]?.at ?? ""));

  return (
    <>
      <PageTitle title="User activity" sub="See who signed in and what every user has done." />
      <Card className="grid grid-cols-2 gap-px overflow-hidden bg-border p-0 md:grid-cols-4 md:p-0">
        {stats.map(([label, n, sub]) => (
          <div key={label} className="bg-card px-5 py-4">
            <p className="text-[12px] text-muted-foreground">{label}</p><p className="text-[22px] font-semibold">{n}</p>
            {sub && <p className="text-[12px] text-emerald-700">{sub}</p>}
          </div>
        ))}
      </Card>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="grid gap-3 md:px-4 md:py-4">
          <div className="flex flex-wrap gap-2.5">
            <div className="relative w-60">
              <Search size={15} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search activity" type="search" placeholder="Search activity…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="w-48"><SelectField aria-label="User" options={staff.map((s) => s.name)} empty="All users" value={user} onValueChange={setUser} /></div>
            <div className="w-40"><SelectField aria-label="Action" options={Object.keys(TONE)} empty="All actions" value={kind} onValueChange={setKind} /></div>
          </div>
          <DataTable columns={["When", "User", "Action", "Details"]} empty="No activity matches." rows={shown.slice(0, 100).map((a, i) => ({
            key: `${a.at}-${i}`,
            cells: [<span key="w" className="whitespace-nowrap text-muted-foreground">{formatDayTime(a.at)}</span>,
              <Person key="u" name={nameOf(a.by)} sub={staff.find((s) => s.id === a.by)?.role} />,
              <Badge key="k" tone={TONE[a.kind]}>{a.kind}</Badge>, a.details],
          }))} />
        </Card>
        <Card className="grid gap-3 md:px-4 md:py-4">
          <div><h3>Users overview</h3><p className="text-[12px] text-muted-foreground">Last activity per account</p></div>
          <ul className="grid">
            {latest.map(({ s, mine }) => (
              <li key={s.id} className="flex items-center gap-2.5 border-b border-border py-2 last:border-b-0">
                <span className="relative"><Avatar name={s.name} /><span aria-hidden className={cn("absolute right-0 bottom-0 size-2 rounded-full border border-card", mine[0] && Date.now() - Date.parse(mine[0].at) < DAY ? "bg-emerald-500" : "bg-zinc-300")} /></span>
                <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-medium">{s.name}</span><span className="block text-[12px] text-muted-foreground">{mine[0] ? `Last active ${ago(mine[0].at)}` : "No activity yet"}</span></span>
                <span className="text-[12px] text-muted-foreground">{mine.length}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
