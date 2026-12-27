import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Notice } from "@shared/components/content";
import { Field } from "@shared/components/form";
import { LoginLayout } from "@shared/components/site";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { api, useAction } from "@shared/lib/api";
import { WEBSITE_URL } from "@shared/lib/env";
import type { User } from "@shared/lib/types";
import { useSession } from "@/lib/session";

export function LoginPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { setUser } = useSession();
  const { busy, error, run } = useAction();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    void run(async () => { setUser(await api<User>("/login", f)); navigate(state?.from ?? "/", { replace: true }); });
  };

  return (
    <>
      <LoginLayout photo="torkham" back={WEBSITE_URL + "/"} note="File a complaint and follow it until it is closed.">
        <form onSubmit={submit} className="grid gap-5">
          <div className="grid gap-1.5"><h1>Log in</h1><p className="text-muted-foreground">See your complaints and reply to them.</p></div>
          {error && <Notice tone="bad">{error.message}</Notice>}
          <Field label="Email">{(a) => <Input {...a} name="email" type="email" required autoComplete="username" />}</Field>
          <Field label="Password">{(a) => <Input {...a} name="password" type="password" required autoComplete="current-password" />}</Field>
          <Button type="submit" disabled={busy}>Log in</Button>
        </form>
        <p className="text-muted-foreground">No account yet? You get one while filing your first complaint. <Button asChild variant="link" size="none"><a href="/start">File a complaint</a></Button></p>
      </LoginLayout>
    </>
  );
}
