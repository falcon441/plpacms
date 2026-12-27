import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@shared/components/ui/button";
import { SAMPLE_CODE } from "@shared/sample/data";
import { FlowLayout } from "@/layouts/FlowLayout";

/** How the two emails look. The backend will send them; these pages are only for looking at the design. */
function Email({ step, subject, to, children }: { step: number; subject: string; to: string; children: ReactNode }) {
  return (
    <FlowLayout photo="tunnel" step={step} note={<><h3>This is the email</h3><p>It shows what the person sees in their inbox.</p></>}>
      <article className="rounded-sm border border-border">
        <header className="border-b border-border bg-muted px-6 py-4"><b>{subject}</b><p className="text-sm text-muted-foreground">From Pakistan Land Port Authority to {to}</p></header>
        <div className="grid gap-5 p-6">{children}</div>
      </article>
    </FlowLayout>
  );
}
const big = "text-[clamp(33px,5vw,44px)] leading-[1.2] font-semibold tracking-[0.01em]";

export const CodeEmailPage = () => (
  <Email step={0} subject={`Your code is ${SAMPLE_CODE}`} to="bilal@example.com">
    <p>Hello Bilal,</p>
    <p>Type this code to confirm your email:</p>
    <p className={big}>{SAMPLE_CODE}</p>
    <p>It works for 10 minutes. If you did not ask for it, ignore this email. We never ask for this code by phone.</p>
    <div><Button asChild><Link to="/register">Back to registration</Link></Button></div>
  </Email>
);

export function ComplaintEmailPage() {
  const [params] = useSearchParams();
  const id = /^CMS-\d{4}-\d+$/.exec(params.get("id") ?? "")?.[0] ?? "CMS-2026-0162";
  return (
    <Email step={2} subject={`We have received your complaint, ${id}`} to="bilal@example.com">
      <p>Hello Bilal,</p>
      <p>Your complaint ID is:</p>
      <p className={big}>{id}</p>
      <p>To follow it, log in with the email and password you chose. We leave your CNIC and the details out of emails to keep them private.</p>
      <div><Button asChild><Link to="/login">Log in</Link></Button></div>
    </Email>
  );
}
