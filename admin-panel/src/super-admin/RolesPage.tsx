import { Plus, RotateCcw, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { LoadError, Loading, PageTitle } from "@shared/components/content";
import { Field, FormError } from "@shared/components/form";
import { Button } from "@shared/components/ui/button";
import { Card } from "@shared/components/ui/card";
import { Checkbox } from "@shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@shared/components/ui/dialog";
import { Input } from "@shared/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@shared/components/ui/radio-group";
import { api, useAction, useQuery } from "@shared/lib/api";
import { PERMISSIONS, type Permission, type Role, type Scope } from "@shared/lib/permissions";
import { cn } from "@shared/lib/utils";

/** The two kinds of role, in the words of the "add user" window. */
const KINDS = [
  { scope: "crossing", title: "Agency user", text: "Works at one agency and one crossing, like an FIA officer at Torkham. Sees only the complaints sent to that desk." },
  { scope: "all", title: "Office user", text: "Works in the head office, like a deputy. Sees the complaints of every agency and crossing." },
] as const;
const kindOf = (r: Role) => (r.scope === "admin" ? "Manages the system" : KINDS.find((k) => k.scope === r.scope)!.title);

interface Line { label: string; key?: Permission; has: (r: Role) => boolean; open: (r: Role) => boolean }
const ticked = (key: Permission): Line => {
  const p = PERMISSIONS.find((x) => x.key === key)!;
  // The super admin's own ticks stay on, so nobody can lock themselves out.
  return { label: p.label, key, has: (r) => r.can.includes(key), open: (r) => r.scope !== "admin" && (p.scopes as readonly Scope[]).includes(r.scope) };
};
/** A rule of the system, shown so the table is complete. */
const fixed = (label: string, has: (r: Role) => boolean): Line => ({ label, has, open: () => false });

const GROUPS: [string, Line[]][] = [
  ["Complaints", [fixed("Open the Complaints page", () => true), fixed("See every complaint", (r) => r.scope !== "crossing"), ticked("reply"), ticked("comment")]],
  ["Pages", [ticked("overview")]],
  ["Administration", [ticked("people"), ticked("crossings"), fixed("Change role permissions", (r) => r.scope === "admin"), fixed("See user activity", (r) => r.scope === "admin")]],
];

export function RolesPage() {
  const { data: roles, error, reload, setData } = useQuery<Role[]>("/staff/roles");
  const [adding, setAdding] = useState(false);
  const action = useAction();
  if (error) return <LoadError message={error.message} retry={reload} />;
  if (!roles) return <Loading />;

  const send = (path: string, body: object) => action.run(async () => setData(await api<Role[]>(path, body)));
  const tick = (role: Role, key: Permission, on: boolean) =>
    send("/staff/roles", { roles: roles.map((r) => (r.name !== role.name ? r : { ...r, can: on ? [...r.can, key] : r.can.filter((p) => p !== key) })) });
  const cell = "border-b border-border px-3 py-2.5 text-center";

  return (
    <>
      <PageTitle title="Permissions" sub="Define what each role can do. Changes are saved at once and apply at the next sign-in.">
        <Button variant="outline" disabled={action.busy} onClick={() => send("/staff/roles/reset", {})}><RotateCcw size={14} className="mr-1.5" />Restore defaults</Button>
        <Button onClick={() => setAdding(true)}><Plus size={15} className="mr-1.5" />New role</Button>
      </PageTitle>
      {action.error && !adding && <FormError>{action.error.message}</FormError>}
      <Card className="overflow-x-auto p-0 md:p-0">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th scope="col" className="border-b border-border px-5 py-3 text-left font-medium text-muted-foreground">Permission</th>
              {roles.map((r) => (
                <th scope="col" key={r.name} className={`${cell} font-medium whitespace-nowrap text-muted-foreground`}>
                  {r.name}
                  {!r.builtIn && <Button variant="ghost" size="icon" className="ml-1 size-6 align-middle" aria-label={`Remove the role ${r.name}`} title="Remove role" onClick={() => send("/staff/roles/remove", { name: r.name })}><X size={13} /></Button>}
                  <span className="block text-[11px] tracking-normal normal-case">{kindOf(r)}</span>
                </th>
              ))}
            </tr>
          </thead>
          {GROUPS.map(([group, lines]) => (
            <tbody key={group}>
              <tr><th scope="colgroup" colSpan={roles.length + 1} className="border-b border-border bg-surface px-5 py-1.5 text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{group}</th></tr>
              {lines.map((line) => (
                <tr key={line.label}>
                  <td className="border-b border-border px-5 py-2.5">{line.label}</td>
                  {roles.map((r) => (
                    <td key={r.name} className={cell}>
                      <Checkbox aria-label={`${line.label}, ${r.name}`} className="size-4 align-middle disabled:opacity-30 [&_svg]:size-3" checked={line.has(r)} disabled={!line.open(r) || action.busy} onCheckedChange={(on) => line.key && tick(r, line.key, on === true)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </Card>
      {adding && <NewRole onClose={() => setAdding(false)} onAdded={(next) => { setData(next); setAdding(false); }} />}
    </>
  );
}

function NewRole({ onClose, onAdded }: { onClose: () => void; onAdded: (roles: Role[]) => void }) {
  const [scope, setScope] = useState<Scope>("crossing");
  const [can, setCan] = useState<Permission[]>(["reply", "comment"]);
  const { busy, error, run } = useAction();
  const offered = PERMISSIONS.filter((p) => (p.scopes as readonly Scope[]).includes(scope));
  const choose = (next: string) => { setScope(next as Scope); setCan(next === "crossing" ? ["reply", "comment"] : ["overview", "comment"]); };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get("name");
    void run(async () => onAdded(await api<Role[]>("/staff/roles/add", { name, scope, can })));
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>New role</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <Field label="Role name" error={error?.message}>{(a) => <Input {...a} name="name" required placeholder="For example: Inspector" />}</Field>
          <fieldset className="grid gap-2">
            <legend className="pb-1.5 font-semibold">Who is this role for?</legend>
            <RadioGroup value={scope} onValueChange={choose} aria-label="Who is this role for" className="grid gap-2">
              {KINDS.map((k) => (
                <label key={k.scope} className={cn("flex cursor-pointer gap-3 rounded-md border border-card-border p-3", scope === k.scope && "border-primary bg-surface")}>
                  <RadioGroupItem value={k.scope} aria-label={k.title} />
                  <span><b>{k.title}</b><span className="block text-sm text-muted-foreground">{k.text}</span></span>
                </label>
              ))}
            </RadioGroup>
          </fieldset>
          <fieldset className="grid gap-1">
            <legend className="pb-1 font-semibold">What can they do?</legend>
            <p className="text-sm text-muted-foreground">Everyone can open the complaints they see. Tick what else is allowed.</p>
            {offered.map((p) => (
              <label key={p.key} className="flex min-h-8 cursor-pointer items-center gap-2.5">
                <Checkbox aria-label={p.label} checked={can.includes(p.key)} onCheckedChange={(on) => setCan(on === true ? [...can, p.key] : can.filter((x) => x !== p.key))} />
                {p.label}
              </label>
            ))}
          </fieldset>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>Add role</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
