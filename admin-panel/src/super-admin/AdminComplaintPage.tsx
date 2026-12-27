import { Link, useParams } from "react-router-dom";
import { LoadError, Loading, PageTitle, StatusTag, Todo } from "@shared/components/content";
import { Button } from "@shared/components/ui/button";
import { BackLink, Details, Reached, TwoPane, useComplaint, WhatTheyWrote } from "@/components/complaints";
import { newLoginUrl } from "./urls";

/** The super admin can read a complaint but not answer it. */
export function AdminComplaintPage() {
  const { id } = useParams();
  const { data: c, error, reload } = useComplaint(id);
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!c) return <Loading />;
  return (
    <>
      <BackLink to="/admin/complaints">Back to complaints</BackLink>
      <PageTitle title={`${c.type} at ${c.crossing}`} sub={`${c.id}, from ${c.from}`}><StatusTag status={c.status} late={c.late} /></PageTitle>
      {!c.officer && c.open && (
        <Todo title={`No officer has a login for ${c.agency} at ${c.crossing}`} text="Nobody can answer this complaint yet.">
          <Button asChild><Link to={newLoginUrl(c.agency, c.crossing)}>Create a login</Link></Button>
        </Todo>
      )}
      <TwoPane main={<><WhatTheyWrote c={c} /><Reached c={c} /></>} side={<Details c={c} extra={[["From", c.from], ["Officer", c.officer ?? "None"]]} />} />
    </>
  );
}
