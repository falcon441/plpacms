import type { FormEvent, ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Notice } from "@shared/components/content";
import { Field } from "@shared/components/form";
import { LoginLayout, photos } from "@shared/components/site";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { api, useAction } from "@shared/lib/api";
import type { Staff } from "@shared/lib/types";
import { PANELS, panelOf } from "@/lib/panels";
import { useSession } from "@/lib/session";

export const StaffLoginLayout = ({ photo, children }: { photo: keyof typeof photos; children: ReactNode }) => (
  <LoginLayout photo={photo}>{children}</LoginLayout>
);

export function LoginPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { staff, loading, setStaff } = useSession();
  const { busy, error, run } = useAction();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    void run(async () => {
      const who = await api<Staff>("/staff/login", f);
      setStaff(who);
      navigate(state?.from ?? PANELS[panelOf(who)].home, { replace: true });
    });
  };

  if (loading) return null;
  if (staff) return <Navigate to={state?.from ?? PANELS[panelOf(staff)].home} replace />;

  return (
    <StaffLoginLayout photo="queue">
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-1.5"><h1>Log in</h1><p className="text-muted-foreground">For staff. Use your work email.</p></div>
        {state?.passwordSet && !error && <Notice>Your password is saved. Log in with it now.</Notice>}
        {error && <Notice tone="bad">{error.message}</Notice>}
        <Field label="Work email">{(a) => <Input {...a} name="email" type="email" required autoComplete="username" />}</Field>
        <Field label="Password">{(a) => <Input {...a} name="password" type="password" required autoComplete="current-password" />}</Field>
        <Button type="submit" disabled={busy}>Log in</Button>
      </form>
      <p className="text-sm text-muted-foreground">The super admin makes your login. If you forget the password, ask them for a new one.</p>
    </StaffLoginLayout>
  );
}
