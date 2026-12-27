import { Link } from "react-router-dom";
import { complaintFacts, Facts, History, LoadError, Loading, StatusTag } from "@shared/components/content";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { api, useQuery } from "@shared/lib/api";
import { TEST_MODE } from "@shared/lib/env";
import type { Complaint } from "@shared/lib/types";
import { ComplaintTable, nextForUser, TitleCard, YourTurn } from "@/components/panel";
import { useSession } from "@/lib/session";

export function OverviewPage() {
  const { user } = useSession();
  const { data, error, reload } = useQuery<Complaint[]>("/complaints");
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!data) return <Card><Loading /></Card>;

  const c = data.find((x) => x.open);
  if (!c) return (
    <>
      <TitleCard title={`Hello, ${user?.firstName}`} sub="You have no open complaint."><Button asChild><Link to="/complaints/new">File a complaint</Link></Button></TitleCard>
      <ComplaintTable items={data} />
    </>
  );
  const sample = async (action: string) => { await api(`/complaints/${c.id}/sample-reply`, { action }); await reload(); };
  return (
    <>
      <TitleCard title={`${c.type} at ${c.crossing}`} sub={`${c.id}. With ${c.holder}${c.withDirector ? "" : `, ${c.agency}`}.`}><StatusTag status={c.status} forUser /></TitleCard>
      <YourTurn c={c} onChange={() => reload()} />
      {TEST_MODE && c.status !== "Waiting for user" && c.status !== "Resolved" && (
        <p className="text-sm text-muted-foreground">
          Sample version: see this page when the officer{" "}
          <Button variant="link" size="none" className="text-sm" onClick={() => sample("ask")}>asks for a paper</Button> or{" "}
          <Button variant="link" size="none" className="text-sm" onClick={() => sample("resolve")}>marks it as resolved</Button>.
        </p>
      )}
      <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <Card className="grid gap-5">
          <h3>What has happened so far</h3>
          <History items={c.history} next={nextForUser(c)} />
          <div><Button asChild variant="link"><Link to={`/complaints/${c.id}`}>Open the complaint and messages</Link></Button></div>
        </Card>
        <Card className="grid gap-3.5 md:px-[22px] md:py-5"><h3>Your complaint</h3><Facts items={complaintFacts(c)} /></Card>
      </div>
    </>
  );
}
