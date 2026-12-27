import type { ReactNode } from "react";
import { Brand, HeaderBar, photos, SlimFooter } from "@shared/components/site";
import { buttonVariants } from "@shared/components/ui/button";
import { WEBSITE_URL } from "@shared/lib/env";
import { cn } from "@shared/lib/utils";

const STEPS = ["Registration", "Complaint", "Complaint ID"];

/** Registration, complaint form and complaint ID: a photo with one short note, and the form beside it. */
export function FlowLayout({ photo, note, step, children }: { photo: keyof typeof photos; note: ReactNode; step?: number; children: ReactNode }) {
  return (
    <>
      <HeaderBar><Brand /><a href={WEBSITE_URL + "/"} className={buttonVariants({ variant: "link", size: "inline" })}>Leave and come back later</a></HeaderBar>
      <div className="grid flex-1 content-start lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)] lg:content-stretch">
        <aside className="relative overflow-hidden lg:before:absolute lg:before:inset-0 lg:before:z-1 lg:before:bg-linear-to-b lg:before:from-white/50 lg:before:to-transparent lg:before:to-38%">
          <img {...photos[photo]} className="h-[130px] w-full object-cover object-[50%_45%] md:h-[170px] lg:absolute lg:inset-0 lg:h-full lg:object-[44%_0]" />
          <div className="edge-l edge-r relative z-2 grid gap-2 pt-[18px] lg:pt-11 lg:pr-10 [&>*]:max-w-[380px] [&_h3]:text-[22px]">{note}</div>
        </aside>
        <main className="edge-l edge-r grid content-start gap-5 pt-5 pb-8 lg:pt-7 lg:pl-12">
          {step !== undefined && (
            <ol className="flex flex-wrap gap-x-[30px] gap-y-1 border-b border-border text-[16px] text-muted-foreground">
              {STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={cn("-mb-px border-b-[3px] border-transparent pb-3", i === step && "border-foreground font-semibold text-foreground")}>{s}</li>)}
            </ol>
          )}
          {children}
        </main>
      </div>
      <SlimFooter />
    </>
  );
}
