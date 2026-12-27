import { useParams } from "react-router-dom";
import { LoadError, Loading, Messages, PageTitle, SendBox, StatusTag } from "@shared/components/content";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { BackLink, Details, Problem, StaffComments, TwoPane, useComplaint } from "@/components/complaints";
import { can } from "@/lib/panels";
import { useStaff } from "@/lib/session";

export function AgencyComplaintPage() {
  const { id } = useParams();
  const me = useStaff();
  const { data: c, error, reload, post, busy, problem } = useComplaint(id);
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!c) return <Loading />;
  const mayReply = can(me, "reply");
  const act = (action: string) => () => post("action", { action });
  const pending = c.status === "Pending";

  return (
    <>
      <BackLink to="/agency">Back to complaints</BackLink>
      <PageTitle title={c.type} sub={`${c.id}, from ${c.from}`}><StatusTag status={c.status} late={c.late} /></PageTitle>
      {c.open && mayReply && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {pending && <Button disabled={busy} onClick={act("start")}>Start work</Button>}
          {c.status !== "Resolved" && <Button disabled={busy} variant={pending ? "outline" : "default"} onClick={act("resolve")}>Mark as resolved</Button>}
          {c.status !== "Resolved" && <Button disabled={busy} variant="outline" onClick={act("ask")}>Ask for a paper</Button>}
          <Button disabled={busy} variant="link" onClick={() => confirm("Mark this complaint as fake? It will be closed.") && act("fake")()}>Mark as fake</Button>
        </div>
      )}
      <Problem>{problem}</Problem>
      <TwoPane
        main={<>
          <Card><h3>Messages with the user</h3><Messages items={c.messages} me={me.name} />{c.open && mayReply && <SendBox label="Reply to the user" button="Send" onSend={(text) => post("messages", { text })} />}</Card>
          <StaffComments c={c} onPost={(text) => post("notes", { text })} />
        </>}
        side={<Details c={c} extra={[["CNIC", "Confirmed"], ["Officer", c.officer ?? "None"], ["Time left", c.timeLeft]]} />}
      />
    </>
  );
}
