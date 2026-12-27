import { LoadError, Loading, PageTitle } from "@shared/components/content";
import { Card } from "@shared/components/ui/card";
import { DataTable, Table, TableCell, TableHead } from "@shared/components/ui/table";
import { useQuery } from "@shared/lib/api";
import type { Crossing } from "@shared/lib/types";
import { formatDay } from "@shared/lib/utils";
import { IdLink } from "@/components/complaints";
import { useComplaints } from "@/lib/complaints";

export function DirectorOverviewPage() {
  const { items, error, reload } = useComplaints();
  const crossings = useQuery<Crossing[]>("/staff/crossings");
  const agencies = useQuery<string[]>("/agencies");
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!items || !crossings.data || !agencies.data) return <Loading />;
  const open = items.filter((c) => c.open);
  const late = open.filter((c) => c.late);
  const count = (crossing: string, agency?: string) => open.filter((c) => c.crossing === crossing && (!agency || c.agency === agency)).length;

  return (
    <>
      <PageTitle title={`${open.length} complaints are open, ${late.length} are late`} sub="A complaint comes to you when nobody has replied in 3 days." />
      <section className="grid gap-2.5">
        <h3>Late, with you now</h3>
        <Card><DataTable columns={["ID", "Complaint", "Where", "Officer", "Filed"]} empty="Nothing is late." rows={late.map((c) => ({
          key: c.id, cells: [<IdLink key="i" to={`/director/complaints/${c.id}`}>{c.id}</IdLink>, c.text, `${c.agency}, ${c.crossing}`, c.officer ?? "None", formatDay(c.filedAt)],
        }))} /></Card>
      </section>
      <section className="grid gap-2.5">
        <h3>Open complaints by crossing</h3>
        <Card>
          <Table className="-my-2 table-fixed [&_tbody_tr:last-child>*]:border-b-0">
            <thead><tr><TableHead>Crossing</TableHead>{[...agencies.data, "Total"].map((a) => <TableHead key={a} className="text-right">{a}</TableHead>)}</tr></thead>
            <tbody>{crossings.data.map(({ name }) => (
              <tr key={name}><TableCell>{name}</TableCell>{agencies.data!.map((a) => { const n = count(name, a); return <TableCell key={a} className={n ? "text-right" : "text-right text-muted-foreground"}>{n}</TableCell>; })}<TableCell className="text-right font-bold">{count(name)}</TableCell></tr>
            ))}</tbody>
          </Table>
        </Card>
      </section>
    </>
  );
}
