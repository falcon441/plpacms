import { cn, initials } from "@shared/lib/utils";

export const Avatar = ({ name }: { name: string }) => (
  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-medium text-muted-foreground">{initials(name)}</span>
);

export const Person = ({ name, sub }: { name: string; sub?: string }) => (
  <span className="flex items-center gap-2.5">
    <Avatar name={name} />
    <span className="leading-tight"><span className="block font-medium">{name}</span>{sub && <span className="block text-[12px] text-muted-foreground">{sub}</span>}</span>
  </span>
);

const TONES = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-700", grey: "border-zinc-200 bg-zinc-100 text-zinc-600",
  blue: "border-blue-200 bg-blue-50 text-blue-700", violet: "border-violet-200 bg-violet-50 text-violet-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
};
export type Tone = keyof typeof TONES;
export const Badge = ({ tone, children }: { tone: Tone; children: string }) => <span className={cn("inline-block rounded-md border px-2 py-px text-[12px] font-medium whitespace-nowrap", TONES[tone])}>{children}</span>;
