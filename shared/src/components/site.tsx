import type { ReactNode } from "react";
import { Button } from "@shared/components/ui/button";
import { PORTAL_URL, WEBSITE_URL } from "@shared/lib/env";
import torkham from "@shared/assets/torkham.jpg";
import tunnel from "@shared/assets/tunnel.jpg";
import queue from "@shared/assets/trucks-queue.jpg";
import peaks from "@shared/assets/peaks.jpg";
import highway from "@shared/assets/highway.jpg";
import logo from "@shared/assets/plpa-logo.png";
import { cn } from "@shared/lib/utils";

/** Free photos from Unsplash (Unsplash License, no credit needed). */
export const photos = {
  peaks: { src: peaks, alt: "Snow covered mountains at Khunjerab Pass" },
  highway: { src: highway, alt: "The Karakoram Highway running towards snow covered mountains" },
  torkham: { src: torkham, alt: "Trucks queuing on the road above the Torkham border terminal" },
  tunnel: { src: tunnel, alt: "Loaded trucks on the road below a railway tunnel near Torkham" },
  queue: { src: queue, alt: "A line of trucks on a mountain road at Landi Kotal" },
};

const links = {
  how: WEBSITE_URL + "/how-it-works", help: WEBSITE_URL + "/help",
  login: PORTAL_URL + "/login", start: PORTAL_URL + "/start",
};

export const Logo = ({ className }: { className?: string }) => <img src={logo} alt="" className={cn("shrink-0 rounded-full", className)} />;

export const Brand = ({ sub, href = WEBSITE_URL + "/" }: { sub?: string; href?: string | null }) => {
  const inner = <><Logo className="size-13" /><span>Pakistan Land Port Authority{sub && <span className="block text-sm font-normal text-muted-foreground">{sub}</span>}</span></>;
  const cls = "flex min-h-11 items-center gap-3 text-[21px] leading-[1.2] font-bold";
  return href ? <a href={href} className={cls}>{inner}</a> : <span className={cls}>{inner}</span>;
};

export const HeaderBar = ({ children }: { children: ReactNode }) => (
  <header className="border-b-[3px] border-stone bg-background">
    <div className="shell flex min-h-[76px] flex-wrap items-center justify-between gap-x-7 gap-y-1.5 py-2.5">{children}</div>
  </header>
);

export function SiteHeader() {
  const link = "flex min-h-11 items-center transition-colors hover:text-primary";
  return (
    <HeaderBar>
      <Brand />
      <nav aria-label="Main" className="flex flex-wrap items-center gap-x-[26px] gap-y-1">
        <a className={link} href={links.how}>How it works</a>
        <a className={link} href={links.help}>Help</a>
        <a className={link} href={links.login}>Log in</a>
        <Button asChild><a href={links.start}>File a complaint</a></Button>
      </nav>
    </HeaderBar>
  );
}

const footLink = "flex min-h-[28px] items-center text-muted-foreground transition-colors hover:text-primary";

export function SiteFooter() {
  const h = "mb-2 text-base font-semibold text-primary";
  return (
    <footer className="relative mt-auto overflow-hidden border-t-[3px] border-stone bg-background">
      <div className="shell relative grid grid-cols-2 gap-x-8 gap-y-4 py-5 lg:content-center lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_240px]">
        <div className="col-span-2 grid content-start justify-items-start gap-2.5 lg:col-span-1">
          <div className="flex items-center gap-3"><Logo className="size-13" /><strong className="text-[22px] leading-tight text-primary">Pakistan Land Port Authority</strong></div>
          <p className="max-w-[34em] text-[15px] text-muted-foreground">Facilitating trade and transit. File and follow your complaints about services at Pakistan’s border crossings.</p>
          <p className="text-[15px] text-muted-foreground">Email: add address<br />Helpline: add number</p>
        </div>
        <nav aria-label="Quick links"><h3 className={h}>Quick links</h3><a className={footLink} href={links.how}>How it works</a><a className={footLink} href={links.help}>Help</a></nav>
        <nav aria-label="Complaints"><h3 className={h}>Complaints</h3><a className={footLink} href={links.start}>File a complaint</a><a className={footLink} href={links.login}>Log in to follow yours</a></nav>
        {/* A faint emblem, level with the columns. */}
        <Logo className="pointer-events-none hidden size-[220px] -my-4 self-center justify-self-end opacity-[0.11] grayscale lg:block" />
      </div>
      <div className="relative bg-primary text-primary-foreground">
        <div className="shell flex flex-wrap items-center justify-between gap-4 py-3">
          <p className="text-[15px] text-white/85">Copyright {new Date().getFullYear()} © Pakistan Land Port Authority. All rights reserved.</p>
          <ul aria-label="Agencies" className="flex flex-wrap gap-2">
            {["FIA", "Customs", "ANF", "NLC"].map((a) => <li key={a} className="rounded-sm border border-stone px-2.5 py-1 text-xs font-bold">{a}</li>)}
          </ul>
        </div>
      </div>
    </footer>
  );
}

export function SlimFooter({ wide }: { wide?: boolean }) {
  return (
    <footer className="mt-auto border-t-[3px] border-stone bg-background text-sm text-muted-foreground">
      <div className={cn("shell flex flex-wrap items-center justify-between gap-x-8 gap-y-1.5 py-3.5", wide && "max-w-[1400px] lg:w-[88%]")}>
        <strong className="flex items-center gap-2.5 text-foreground"><Logo className="size-8" />Pakistan Land Port Authority</strong>
        <nav aria-label="Footer" className="flex gap-x-[26px]"><a className={footLink} href={links.how}>How it works</a><a className={footLink} href={links.help}>Help</a></nav>
        <span>Helpline: add number</span>
      </div>
    </footer>
  );
}

/** A whole screen for logging in: the form on one side, a photo on the other. No menu bar or footer. */
export function LoginLayout({ photo, note = "For staff of the Authority and the agencies.", back, children }: { photo: keyof typeof photos; note?: string; back?: string; children: ReactNode }) {
  return (
    <main className="grid flex-1 bg-background [--control-h:48px] [--control-y:11px] [&_input:focus-visible]:outline-none lg:grid-cols-2">
      <div className="flex min-h-screen flex-col gap-8 px-5 py-6 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Brand href={back ?? null} />
          {back && <a href={back} className="text-sm font-semibold text-muted-foreground hover:text-foreground">← Back to website</a>}
        </div>
        <div className="m-auto grid w-full max-w-[400px] gap-6 pb-10 [&_button[type=submit]]:w-full">{children}</div>
      </div>
      <div className="relative hidden p-3 pl-0 lg:block">
        <div className="relative h-full overflow-hidden rounded-2xl">
          <img {...photos[photo]} className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 grid gap-2 bg-linear-to-t from-primary/95 via-primary/70 to-transparent p-10 pt-28 text-white">
            <p className="text-[30px] leading-tight font-bold">Facilitating trade and transit</p>
            <p className="max-w-[30em] text-white/85">{note}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
