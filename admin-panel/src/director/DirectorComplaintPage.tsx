import { useParams } from "react-router-dom";
import { LoadError, Loading, PageTitle, StatusTag } from "@shared/components/content";
import { BackLink, Details, Problem, Reached, StaffComments, TwoPane, useComplaint, WhatTheyWrote } from "@/components/complaints";
import { signatureOf } from "@/lib/panels";
import { useStaff } from "@/lib/session";

export function DirectorComplaintPage() {
  const { id } = useParams();
  const me = useStaff();
  const { data: c, error, reload, post, problem } = useComplaint(id);
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!c) return <Loading />;
  return (
    <>
      <BackLink to="/director/complaints">Back to all complaints</BackLink>
      <PageTitle title={`${c.type} at ${c.crossing}`} sub={`${c.id}. ${c.holder ? `With ${c.holder}.` : "No officer has it yet."}`}><StatusTag status={c.status} late={c.late} /></PageTitle>
      <Problem>{problem}</Problem>
      <TwoPane
        main={<><WhatTheyWrote c={c} /><Reached c={c} /><StaffComments c={c} as={signatureOf(me)} onPost={(text) => post("notes", { text })} /></>}
        side={<Details c={c} extra={[["From", c.from], ["Officer", c.officer ?? "None"]]} />}
      />
    </>
  );
}
