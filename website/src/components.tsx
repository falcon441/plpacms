import type { ReactNode } from "react";
import { photos } from "@shared/components/site";
import { cn } from "@shared/lib/utils";

/** Photo behind the heading on a computer; under the heading on a phone, so the words stay readable. */
export function PhotoHeading({ photo, short, children }: { photo: keyof typeof photos; short?: boolean; children: ReactNode }) {
  return (
    <section className={cn("relative flex flex-col-reverse lg:block", short ? "lg:h-[360px]" : "lg:h-[650px]")}>
      {/* Fades the sky so the dark heading stays readable over the photo. */}
      <div aria-hidden className={cn("pointer-events-none absolute top-0 left-0 z-1 hidden lg:block", short ? "h-full w-1/2 bg-linear-to-r from-white/95 via-white/75 to-transparent" : "h-3/5 w-full bg-linear-to-b from-white/95 via-white/70 to-transparent")} />
      <img {...photos[photo]} className={cn("h-[260px] w-full object-cover object-[45%_60%] md:h-[330px] lg:absolute lg:inset-0 lg:h-full", short ? "lg:object-[50%_40%]" : "lg:object-[50%_70%]")} />
      <div className="shell relative z-2 py-7 lg:pt-12">{children}</div>
    </section>
  );
}

export const SideNote = ({ title, children }: { title: string; children: ReactNode }) => (
  <aside className="grid gap-2.5 border-t-[3px] border-stone pt-3.5"><h3>{title}</h3>{children}</aside>
);
