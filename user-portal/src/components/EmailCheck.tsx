import { useEffect, useState } from "react";
import { Field } from "@shared/components/form";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { api, useAction } from "@shared/lib/api";
import { TEST_MODE } from "@shared/lib/env";

/** Email with its code right under it. `onVerified` gets a one-time token, or "" when the email is changed. */
export function EmailCheck({ firstName, error, onVerified }: { firstName: string; error?: string; onVerified: (token: string) => void }) {
  const [step, setStep] = useState<"email" | "code" | "done">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [testCode, setTestCode] = useState("");
  const { busy, error: problem, run, setError } = useAction();

  // A new message from the form below replaces the old one about the code, so it can be seen.
  useEffect(() => { if (error) setError(null); }, [error]);

  const send = () => run(async () => {
    const r = await api<{ testCode?: string }>("/register/send-code", { email, firstName });
    setTestCode(r.testCode ?? "");
    setCode("");
    setStep("code");
  });
  const verify = () => run(async () => {
    const { emailToken } = await api<{ emailToken: string }>("/register/verify-code", { email, code });
    setStep("done");
    onVerified(emailToken);
  });
  const change = () => { setStep("email"); setError(null); onVerified(""); };
  /** Enter inside these two boxes presses the button beside them, not Register. */
  const enter = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); fn(); } };

  return (
    <div className="grid gap-4">
      <Field label="Email" error={step !== "code" ? problem?.message ?? error : undefined}>
        {(a) => (
          <div className="flex gap-2.5">
            <Input {...a} type="email" autoComplete="email" required value={email} readOnly={step !== "email"} onChange={(e) => setEmail(e.target.value)} onKeyDown={step === "email" ? enter(send) : undefined} />
            {step === "email"
              ? <Button variant="outline" className="min-w-28 whitespace-nowrap" onClick={send} disabled={busy}>Send code</Button>
              : <Button variant="outline" className="min-w-28" onClick={change}>Change</Button>}
          </div>
        )}
      </Field>
      {step === "code" && (
        <div className="grid gap-2">
          <Field label="Code from your email" error={problem?.message ?? error}>
            {(a) => (
              <div className="flex gap-2.5">
                <Input {...a} autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6 digits" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} onKeyDown={enter(verify)} />
                <Button className="min-w-28" onClick={verify} disabled={busy}>Verify</Button>
              </div>
            )}
          </Field>
          <p className="text-sm text-muted-foreground">
            Nothing came? <Button variant="link" size="none" className="text-sm" onClick={send}>Send it again</Button>
            {TEST_MODE && testCode && <> Sample code: {testCode}. <a className="text-primary underline underline-offset-[3px]" href="/preview/code-email" target="_blank" rel="noreferrer">See the sample email</a></>}
          </p>
        </div>
      )}
      {step === "done" && <p role="status" className="-mt-2 font-semibold text-success"><span aria-hidden>✓</span> Email verified</p>}
    </div>
  );
}
