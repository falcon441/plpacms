import { LoadError, Loading, PageTitle } from "@shared/components/content";
import { Card } from "@shared/components/ui/card";
import { DataTable, type GroupRow, type Row } from "@shared/components/ui/table";
import type { StaffComplaint } from "@shared/lib/types";
import { IdLink } from "@/components/complaints";
import { useComplaints } from "@/lib/complaints";
import { useStaff } from "@/lib/session";

const GROUPS: [string, (c: StaffComplaint) => boolean][] = [
  ["New", (c) => c.status === "Pending" && !c.late],
  ["In progress", (c) => c.status === "In progress" && !c.late],
  ["Waiting for the user", (c) => c.status === "Waiting for user"],
  ["Late, now with the Managing Director", (c) => c.late],
  ["Answered or closed", (c) => !c.open || c.status === "Resolved"],
];

export function AgencyListPage() {
  const me = useStaff();
  const { items, error, reload } = useComplaints();
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!items) return <Loading />;

  const rows = GROUPS.flatMap(([title, belongs]): (Row | GroupRow)[] => {
    const list = items.filter(belongs);
    if (!list.length) return [];
    return [{ key: title, group: `${title} (${list.length})` }, ...list.map((c) => ({
      key: c.id,
      cells: [<IdLink key="i" to={`/agency/complaints/${c.id}`}>{c.id}</IdLink>, <span key="t" className="line-clamp-2">{c.text}</span>, c.from, c.type, <span key="l" className={c.late ? "font-semibold text-destructive" : undefined}>{c.timeLeft}</span>],
    }))];
  });
  return (
    <>
      <PageTitle title={`${me.agency} at ${me.crossing}`} sub="Only complaints for this agency at this crossing." />
      <Card><DataTable columns={["ID", "Complaint", "From", "Type", "Time left"]} rows={rows} empty="No complaints yet." /></Card>
    </>
  );
}
