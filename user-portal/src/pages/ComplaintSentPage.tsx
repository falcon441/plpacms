import { Link, useParams } from "react-router-dom";
import { LoadError, Loading, Notice } from "@shared/components/content";
import { Button } from "@shared/components/ui/button";
import { useQuery } from "@shared/lib/api";
import { TEST_MODE } from "@shared/lib/env";
import type { Complaint } from "@shared/lib/types";
import { FlowLayout } from "@/layouts/FlowLayout";
import { useSession } from "@/lib/session";

export function ComplaintSentPage() {
  const { id } = useParams();
  const { user } = useSession();
  const { data: c, error, reload } = useQuery<Complaint>(`/complaints/${id}`);
  return (
    <FlowLayout photo="tunnel" step={2} note={<><h3>What happens now</h3><p>The officer reads it and writes to you. We email you each time something changes.</p></>}>
      {error ? <LoadError message={error.message} retry={reload} /> : !c ? <Loading /> : (
        <div className="grid gap-5">
          <Notice>We have received your complaint.</Notice>
          <div className="grid gap-1.5"><p>Your complaint ID</p><p className="text-[clamp(33px,5vw,44px)] leading-[1.2] font-semibold tracking-[0.01em]">{c.id}</p></div>
          <p>{c.withDirector ? "It has gone to the Managing Director’s office." : `The ${c.agency} officer at ${c.crossing} has been told.`} We have also sent this ID to {user?.email}.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button asChild><Link to="/login">Log in to your account</Link></Button>
            {TEST_MODE && <Button asChild variant="link"><Link to={`/preview/complaint-email?id=${c.id}`}>See the email</Link></Button>}
          </div>
        </div>
      )}
    </FlowLayout>
  );
}
