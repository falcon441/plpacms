import { PhotoHeading, SideNote } from "@/components";
import { Steps } from "@shared/components/content";
import { Field } from "@shared/components/form";
import { photos } from "@shared/components/site";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { DataTable } from "@shared/components/ui/table";
import { PORTAL_URL } from "@shared/lib/env";
import { usePhoneLookup } from "@shared/lib/phone";
import type { ComplaintType } from "@shared/lib/types";

const PROOF: [ComplaintType, string, string][] = [
  ["Long delay", "You waited for hours", "Your token or entry slip, and the time you joined the line"],
  ["Asked for money", "Someone asked for money", "The amount, the counter number, and the receipt if you got one"],
  ["Goods held", "Your goods are being held", "The GD number, and photos of the goods"],
  ["Bad behaviour", "Staff treated you badly", "The time, the counter, and anyone who saw it"],
  ["Papers or passport", "Your papers or passport have a mistake", "A photo of the page with the mistake"],
];

const AFTER = [
  { label: "Complaint ID", body: "You get it on screen and by email." },
  { label: "Officer", body: "Your complaint goes to the officer responsible. If a paper is missing, they ask you for it." },
  { label: "Updates", body: "Each time something changes, we email you. You can also see it in your account and write back." },
  { label: "Closing", body: "You say whether it is fixed. If it is not, you can reopen it." },
];

const START = PORTAL_URL + "/start";

/** "Already filed a complaint?": takes an 11 digit mobile number and says below the box what is wrong with it. */
function FindTickets() {
  const { phone, problem, type, submit } = usePhoneLookup();

  return (
    <form onSubmit={submit} noValidate className="grid items-center gap-4 rounded-md border border-t-4 border-border border-t-stone bg-background px-4 py-6 shadow-[0_10px_28px_#22272a1f] md:grid-cols-2 md:gap-10 md:px-[26px]">
      <div>
        <h2 className="text-[24px]">Already filed a complaint?</h2>
        <p className="mt-1 text-muted-foreground">Type your phone number to see how your complaint is going.</p>
      </div>
      <Field label="Your phone number" error={problem}>{(a) => (<>
        <div className="flex flex-wrap gap-3">
          <Input {...a} name="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="03xx xxxxxxx" value={phone} onChange={(e) => type(e.target.value)}
            className="min-w-[200px] flex-1 placeholder:tracking-[0.15em] focus-visible:outline-none aria-invalid:border-input" />
          <Button type="submit">Find my tickets</Button>
        </div>
        {!problem && <p className="text-sm text-muted-foreground">The mobile number you registered with, like 03001234567.</p>}
      </>)}</Field>
    </form>
  );
}

export function HomePage() {
  return (
    <main>
      <PhotoHeading photo="torkham">
        <h1 className="max-w-[17em]">Complain about FIA, Customs, ANF or NLC at a border crossing</h1>
        <p className="mt-3 max-w-[52em] text-[18px] md:text-[20px]">Your complaint goes to the officer responsible at that crossing. You can follow it from your own account.</p>
      </PhotoHeading>

      <div className="shell relative -mt-16">
        <FindTickets />
      </div>

      <section className="shell grid items-start gap-7 pt-9 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-12">
        <div className="grid gap-5">
          <h2>What to keep as proof</h2>
          <DataTable plain columns={["What happened", "Keep this"]} rows={PROOF.map(([type, what, keep]) => ({
            key: type, cells: [<Button asChild variant="link" size="none" key="a"><a href={`${START}?type=${encodeURIComponent(type)}`}>{what}</a></Button>, keep],
          }))} />
          <p className="text-muted-foreground">Something else? You can still file. The form has space for your own words.</p>
        </div>
        <SideNote title="Before you start">
          <p>It takes about ten minutes. Have these with you:</p>
          <ul className="grid list-disc gap-[9px] pl-5">
            <li>Your CNIC, to photograph front and back</li>
            <li>An email you can open now, because we send a code to it</li>
            <li>Your mobile number</li>
            <li>The date it happened</li>
          </ul>
        </SideNote>
      </section>

      <div className="shell py-10">
      <section className="grid overflow-hidden rounded-2xl border border-card-border bg-surface lg:grid-cols-2">
        <img {...photos.queue} loading="lazy" className="h-[260px] w-full object-cover lg:h-full lg:min-h-[400px] lg:[contain:size]" />
        <div className="grid content-center gap-5 px-5 py-7 md:px-9 lg:px-12">
          <h2>After you file</h2>
          <Steps wide items={AFTER} className="border-[#c5caca] [&>li:last-child]:border-b-0" />
        </div>
      </section>
      </div>
    </main>
  );
}
