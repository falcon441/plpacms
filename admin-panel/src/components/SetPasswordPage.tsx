import type { FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Notice } from "@shared/components/content";
import { Field } from "@shared/components/form";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { api, ApiError, useAction } from "@shared/lib/api";
import { StaffLoginLayout } from "@/components/LoginPage";

/** Opened from the invite email. */
export function SetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void run(async () => {
      if (f.get("password") !== f.get("again")) throw new ApiError("The two passwords are not the same.", 400);
      await api("/staff/set-password", { token: params.get("token"), password: f.get("password") });
      navigate("/login", { replace: true, state: { passwordSet: true } });
    });
  };

  return (
    <StaffLoginLayout photo="queue">
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-1.5"><h1>Choose a password</h1><p className="text-muted-foreground">You will use it with your work email.</p></div>
        {error && <Notice tone="bad">{error.message}</Notice>}
        <Field label="Password" hint="At least 8 characters.">{(a) => <Input {...a} name="password" type="password" required minLength={8} autoComplete="new-password" />}</Field>
        <Field label="Password again">{(a) => <Input {...a} name="again" type="password" required autoComplete="new-password" />}</Field>
        <Button type="submit" disabled={busy}>Save password</Button>
      </form>
    </StaffLoginLayout>
  );
}
