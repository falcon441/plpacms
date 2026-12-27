import { useState, type FormEvent } from "react";
import { Field, FormError, TwoColumns } from "@shared/components/form";
import { SelectField } from "@shared/components/select-field";
import { Button } from "@shared/components/ui/button";
import { Checkbox } from "@shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@shared/components/ui/dialog";
import { Input } from "@shared/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@shared/components/ui/tabs";
import { api, useAction, useQuery } from "@shared/lib/api";
import { PERMISSIONS, type Permission, type Role, type Scope } from "@shared/lib/permissions";
import type { Staff } from "@shared/lib/types";
import { useAdminLists } from "@/lib/admin-lists";
import { useStaff } from "@/lib/session";

const STEPS = ["Login", "Posting", "Role and permissions"];
const STEP_OF: Record<string, number> = { name: 0, email: 0, password: 0, agency: 1, crossing: 1, role: 2 };

interface Props {
  user?: Staff;
  agency?: string;
  crossing?: string;
  onClose: () => void;
  onSaved: (said: string) => Promise<void>;
}

/** One window for everything about a user: their login, where they are posted, and what they may do. */
export function UserDialog({ user, agency = "", crossing = "", onClose, onSaved }: Props) {
  const me = useStaff();
  const boss = me.scope === "admin";
  const { crossings } = useAdminLists();
  const roles = useQuery<Role[]>("/staff/roles");
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: user?.name ?? "", title: user?.title ?? "", email: user?.email ?? "", password: "", agency: user?.agency ?? agency, crossing: user?.crossing ?? crossing });
  const [type, setType] = useState<"office" | "agency" | undefined>(agency ? "agency" : undefined);
  const [picked, setRole] = useState(user?.role ?? "");
  // Ticks changed in this window. Until then the person's own ticks, or else the role's, are shown.
  const [ticks, setTicks] = useState<Permission[]>();
  const [active, setActive] = useState(user ? user.login !== "Off" : true);
  const { busy, error, run } = useAction();
  const of = (field: string) => (error?.field === field ? error.message : undefined);
  const type_ = (key: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value });

  const kind = type ?? (roles.data?.find((r) => r.name === picked)?.scope === "crossing" ? "agency" : "office");
  const posted = kind === "agency";
  const offered = (roles.data ?? []).filter((r) => (r.scope === "crossing") === posted && (r.scope !== "admin" || boss));
  // The role has to fit the posting. A posting with one role has it chosen already.
  const role = offered.find((r) => r.name === picked) ?? (offered.length === 1 ? offered[0] : undefined);
  const usual = role?.can ?? [];
  const can = ticks ?? (user && role?.name === user.role ? user.own : undefined) ?? usual;
  const listed = role && role.scope !== "admin" ? PERMISSIONS.filter((p) => (p.scopes as readonly Scope[]).includes(role.scope)) : [];
  const same = listed.every((p) => can.includes(p.key) === usual.includes(p.key));

  const done = [
    !!f.name.trim() && /\S+@\S+/.test(f.email) && (user ? !f.password || f.password.length >= 8 : f.password.length >= 8),
    !posted || (!!f.agency.trim() && !!f.crossing),
    !!role,
  ];
  const all = done.every(Boolean);
  const where = posted ? `${f.agency.trim()} at ${f.crossing}` : "Office, sees all crossings";

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Enter moves on to the next step; a new user is saved only from the last one.
    if (!user && step < 2) { if (done[step]) setStep(step + 1); return; }
    if (!all) return;
    void run(async () => {
      try {
        const body = { ...f, id: user?.id, role: role!.name, active, can: !boss ? undefined : same ? null : can };
        const s = await api<Staff>(user ? "/staff/people/update" : "/staff/people", body);
        if (user && f.password) await api("/staff/people/password", { id: s.id, password: f.password });
        await onSaved(user ? `${s.name} has been updated.` : `${s.name} has been added. Give them the password yourself.`);
      } catch (err) {
        const field = (err as { field?: string }).field;
        if (field && field in STEP_OF) setStep(STEP_OF[field]!);
        throw err;
      }
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{user ? `Edit ${user.name}` : "Add user"}</DialogTitle></DialogHeader>
        {!roles.data || !crossings.data ? <p>Loading…</p> : (
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <ol className="grid grid-cols-3 gap-1.5">
              {STEPS.map((label, i) => (
                <li key={label}>
                  <Button variant={i === step ? "default" : "outline"} size="none" className="h-full w-full px-2 py-1.5 text-[13px]" aria-current={i === step ? "step" : undefined} disabled={!user && !done.slice(0, i).every(Boolean)} onClick={() => setStep(i)}>{i + 1}. {label}</Button>
                </li>
              ))}
            </ol>

            {step === 0 && (
              <TwoColumns className="gap-3">
                <Field label="Full name" error={of("name")}>{(a) => <Input {...a} value={f.name} onChange={type_("name")} />}</Field>
                <Field label="Designation">{(a) => <Input {...a} value={f.title} onChange={type_("title")} />}</Field>
                <Field label="Work email" error={of("email")}>{(a) => <Input {...a} type="email" autoComplete="off" disabled={!!user} value={f.email} onChange={type_("email")} />}</Field>
                {(!user || boss) && <Field label={user ? "New password" : "Password"} hint={user ? "Leave empty to keep the current one." : "At least 8 characters."} error={of("password")}>{(a) => <Input {...a} type="password" autoComplete="new-password" value={f.password} onChange={type_("password")} />}</Field>}
              </TwoColumns>
            )}

            {step === 1 && (
              <div className="grid gap-3">
                <Tabs value={kind} onValueChange={(v) => { setType(v as "office" | "agency"); setTicks(undefined); }}>
                  <TabsList className="w-full">
                    <TabsTrigger value="office">Office user</TabsTrigger>
                    <TabsTrigger value="agency">Agency user</TabsTrigger>
                  </TabsList>
                </Tabs>
                {posted ? (
                  <>
                    <TwoColumns className="gap-3">
                      <Field label="Agency name" error={of("agency")}>{(a) => <Input {...a} maxLength={60} autoComplete="off" placeholder="Type the agency" value={f.agency} onChange={type_("agency")} />}</Field>
                      <Field label="Crossing" error={of("crossing")}>{(a) => <SelectField {...a} name="crossing" options={crossings.data!.map((c) => c.name)} empty="Choose" defaultValue={f.crossing} onValueChange={(v) => setF({ ...f, crossing: v })} />}</Field>
                    </TwoColumns>
                    <p className="text-sm text-muted-foreground">They only get complaints for this agency at this crossing.</p>
                  </>
                ) : <p className="rounded-md bg-surface px-3.5 py-2.5 text-sm text-muted-foreground">Office users see all complaints, so no agency or crossing is needed.</p>}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-3">
                <p className="rounded-md bg-surface px-3.5 py-2.5 text-sm"><strong>{f.name.trim()}</strong><span className="block text-muted-foreground">{where}</span></p>
                <Field key={kind} label="Role" error={of("role")}>{(a) => <SelectField {...a} name="role" empty="Choose" defaultValue={role?.name ?? ""} onValueChange={(v) => { setRole(v); setTicks(undefined); }} options={offered.map((r) => r.name)} />}</Field>
                {role?.scope === "admin" && <p className="text-sm text-muted-foreground">The super admin manages users, crossings and agencies.</p>}
                {listed.length > 0 && (
                  <fieldset className="grid gap-1 rounded-md border border-card-border p-3.5">
                    <legend className="px-1.5 text-[13px] font-semibold">Permissions for this person</legend>
                    {listed.map((p) => (
                      <label key={p.key} className="flex min-h-8 cursor-pointer items-center gap-2.5">
                        <Checkbox aria-label={p.label} checked={can.includes(p.key)} disabled={!boss} onCheckedChange={(on) => setTicks(on === true ? [...can, p.key] : can.filter((x) => x !== p.key))} />
                        {p.label}
                      </label>
                    ))}
                    {!boss && <p className="text-sm text-muted-foreground">Only the super admin can change these.</p>}
                    {boss && !same && <div><Button variant="link" size="none" onClick={() => setTicks(usual)}>Use the usual ticks for {role!.name}</Button></div>}
                  </fieldset>
                )}
                <label className="flex cursor-pointer items-center gap-2.5"><Checkbox checked={active} onCheckedChange={(on) => setActive(on === true)} />Account active</label>
              </div>
            )}

            {error && !(error.field && error.field in STEP_OF) && <FormError>{error.message}</FormError>}
            <DialogFooter>
              <Button variant="outline" onClick={step ? () => setStep(step - 1) : onClose}>{step ? "Back" : "Cancel"}</Button>
              {/* The keys stop a click on Next from landing on the Save button that replaces it. */}
              {!user && step < 2 && <Button key="next" disabled={!done[step]} onClick={() => setStep(step + 1)}>Next</Button>}
              {(user || step === 2) && <Button key="save" type="submit" disabled={busy || !all}>Save</Button>}
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
