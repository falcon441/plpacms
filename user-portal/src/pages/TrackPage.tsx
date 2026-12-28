import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LoadError, Loading, PageTitle, StatusTag } from "@shared/components/content";
import { SiteFooter, SiteHeader } from "@shared/components/site";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { DataTable } from "@shared/components/ui/table";
import { api } from "@shared/lib/api";
import { WEBSITE_URL } from "@shared/lib/env";
import type { Complaint } from "@shared/lib/types";
import { formatDayTime } from "@shared/lib/utils";

type Ticket = Pick<Complaint, "id" | "type" | "agency" | "crossing" | "filedAt" | "status">;

/** Reached from "Find my tickets" on the website. No login, so it shows the status only. */
export function TrackPage() {
  const email = decodeURIComponent(useLocation().hash.slice(1));
  const [tickets, setTickets] = useState<Ticket[]>();
  const [failed, setFailed] = useState("");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    setTickets(undefined); setFailed("");
    api<Ticket[]>("/track", { email }).then(setTickets, (e: Error) => setFailed(e.message));
  }, [email, tries]);

  return (
    <>
      <SiteHeader />
      <main className="shell grid flex-1 content-start gap-5 py-8">
        <PageTitle title="Your complaints" sub={email ? `For ${email}` : undefined} />
        {failed ? <LoadError message={failed} retry={() => setTries(tries + 1)} /> : !tickets ? <Loading /> : (
          <Card>
            <DataTable columns={["Complaint ID", "About", "Where", "Filed", "Status"]} empty="We found no complaint for this email address." rows={tickets.map((t) => ({
              key: t.id,
              cells: [t.id, t.type, `${t.agency}, ${t.crossing}`, formatDayTime(t.filedAt), <StatusTag key="s" status={t.status} forUser />],
            }))} />
          </Card>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <Button asChild><Link to="/login">Log in to see replies</Link></Button>
          <Button asChild variant="link" size="none"><a href={WEBSITE_URL + "/"}>Back to home</a></Button>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
