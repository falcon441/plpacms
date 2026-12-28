import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Notice } from "@shared/components/content";
import { Captcha, Field, FormError, TwoColumns } from "@shared/components/form";
import { Button } from "@shared/components/ui/button";
import { DateField } from "@shared/components/date-field";
import { SelectField } from "@shared/components/select-field";
import { Textarea } from "@shared/components/ui/textarea";
import { api, SAMPLE_COMPLAINTS, useAction, useQuery } from "@shared/lib/api";
import { COMPLAINT_TYPES, type Complaint } from "@shared/lib/types";
import { countWords, limitWords, MAX_WORDS } from "@shared/lib/words";
import { Toast } from "@/components/Toast";
import { FlowLayout } from "@/layouts/FlowLayout";
import { clearDraft, readDraft } from "@/lib/draft";

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export function ComplaintFormPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const crossings = useQuery<string[]>("/crossings");
  const agencies = useQuery<string[]>("/agencies");
  const [draft] = useState(readDraft);
  const [captcha, setCaptcha] = useState("");
  const [story, setStory] = useState("");
  const { busy, error, run } = useAction();
  const of = (field: string) => (error?.field === field ? error.message : undefined);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    void run(async () => {
      const c = await api<Complaint>("/complaints", { ...f, captcha });
      clearDraft();
      navigate(`/complaints/${c.id}/sent`, { replace: true });
    });
  };

  return (
    <FlowLayout photo="highway" step={1} note={<><h3>Who reads this</h3><p>The officer for that agency at that crossing.</p></>}>
      <form onSubmit={submit} className="grid gap-5">
        {state?.justRegistered && <Toast title="You are registered" body={state.justRegistered === "review" ? "A person will check your CNIC files." : "Your CNIC details matched the files you sent."} />}
        {SAMPLE_COMPLAINTS && <Notice>Test version: complaints are not sent to anyone or saved yet.</Notice>}
        <h2>Your complaint</h2>
        <TwoColumns>
          <Field label="Crossing" error={of("crossing") ?? crossings.error?.message}>{(a) => <SelectField {...a} name="crossing" options={crossings.data ?? []} empty="Choose" required />}</Field>
          <Field label="Agency" error={of("agency")}>{(a) => <SelectField {...a} name="agency" options={agencies.data ?? []} empty="Choose" defaultValue={draft.agency} required />}</Field>
          <Field label="Type of complaint" error={of("type")}>{(a) => <SelectField {...a} name="type" options={COMPLAINT_TYPES} empty="Choose" defaultValue={draft.type} required />}</Field>
          <Field label="Date it happened" error={of("happenedOn")}>{(a) => <DateField {...a} name="happenedOn" max={today()} defaultValue={today()} />}</Field>
        </TwoColumns>
        <Field label="What happened?" hint={`Say where you were, who you spoke to and what they said. Up to ${MAX_WORDS} words.`} error={of("text")}>{(a) => (<>
          <Textarea {...a} name="text" required maxLength={1000} value={story} onChange={(e) => setStory(limitWords(e.target.value))} />
          <p className="text-right text-sm text-muted-foreground">{countWords(story)} / {MAX_WORDS} words</p>
        </>)}</Field>
        <div><Captcha onChange={setCaptcha} /><FormError>{of("captcha")}</FormError></div>
        {error && !error.field && <Notice tone="bad">{error.message} {error.status === 409 && <Link className="text-primary underline" to="/">Open it</Link>}</Notice>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Sending…" : "Submit complaint"}</Button>
      </form>
    </FlowLayout>
  );
}
