import { useParams } from "react-router-dom";
import { complaintFacts, Facts, History, LoadError, Loading, Messages, SendBox, StatusTag } from "@shared/components/content";
import { FormError } from "@shared/components/form";
import { Card } from "@shared/components/ui/card";
import { api, useAction, useQuery } from "@shared/lib/api";
import type { Complaint } from "@shared/lib/types";
import { nextForUser, TitleCard, YourTurn } from "@/components/panel";
import { useSession } from "@/lib/session";

export function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useSession();
  const { data: c, error, reload, setData } = useQuery<Complaint>(`/complaints/${id}`);
  const send = useAction();
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!c) return <Card><Loading /></Card>;
  return (
    <>
      <TitleCard title={`${c.type} at ${c.crossing}`} sub={c.id}><StatusTag status={c.status} forUser /></TitleCard>
      <YourTurn c={c} onChange={setData} />
      <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <div className="grid gap-5">
          <Card>
            <h3>Messages</h3>
            <Messages items={c.messages} me={`${user?.firstName} ${user?.lastName}`} />
            {c.open && <SendBox label="Write to the officer" button="Send" onSend={(text) => send.run(async () => setData(await api<Complaint>(`/complaints/${c.id}/messages`, { text })))} />}
            <FormError>{send.error?.message}</FormError>
          </Card>
          <Card className="grid gap-5"><h3>What has happened so far</h3><History items={c.history} next={nextForUser(c)} /></Card>
        </div>
        <Card className="grid gap-3.5 md:px-[22px] md:py-5"><h3>Details</h3><Facts items={complaintFacts(c)} /></Card>
      </div>
    </>
  );
}
