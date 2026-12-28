import { PhotoHeading, SideNote } from "@/components";
import { Steps } from "@shared/components/content";
import { Button } from "@shared/components/ui/button";
import { DataTable } from "@shared/components/ui/table";
import { PORTAL_URL } from "@shared/lib/env";

const STEPS = [
  ["Registration", "One page. You give your name, email and a password, type the code we email you, and add your CNIC. We check the CNIC against national identity records."],
  ["Complaint", "Choose the crossing, the agency and the type, then say what happened."],
  ["Complaint ID", "You see it on screen, and we email it to you."],
  ["Reply", "Only the agency you named, at the crossing you named, gets the complaint. You can read the reply and write back in your account."],
  ["Closing", "The officer marks it resolved. It closes only when you agree."],
];

const CROSSINGS = [
  ["Torkham", "Khyber Pakhtunkhwa", "Afghanistan"],
  ["Chaman", "Balochistan", "Afghanistan"],
  ["Taftan", "Balochistan", "Iran"],
  ["Gabd", "Balochistan", "Iran"],
  ["Sost", "Gilgit-Baltistan", "China"],
];

const SUBJECTS = [
  ["Immigration", "Passport and travel document checks."],
  ["Goods and duty", "Clearance, charges and held items."],
  ["Security checks", "Searches and checks for banned items."],
  ["Terminal services", "Cargo handling, queues and facilities."],
];

export function HowItWorksPage() {
  return (
    <main>
      <PhotoHeading photo="peaks" short><h1>How it works</h1></PhotoHeading>
      <section className="shell grid items-start gap-7 pt-9 pb-10 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-12">
        <Steps className="border-border" items={STEPS.map(([t, body], i) => ({ label: `${i + 1}. ${t}`, body }))} />
        <SideNote title="Who can see your complaint">
          <p>The officer at that agency and crossing, the Managing Director’s office, and the system administrator.</p>
          <p>No officer can delete it.</p>
          <div><Button asChild><a href={PORTAL_URL + "/start"}>File a complaint</a></Button></div>
        </SideNote>
      </section>

      <section className="shell grid items-start gap-9 pb-10 lg:grid-cols-2 lg:gap-12">
        <div className="grid content-start gap-4">
          <h2>Where you can file a complaint</h2>
          <DataTable plain columns={["Crossing", "Province", "Border with"]} rows={CROSSINGS.map(([name, province, neighbour]) => ({ key: name!, cells: [<strong key="n">{name}</strong>, province, neighbour] }))} />
        </div>
        <div className="grid content-start gap-4">
          <h2>What you can complain about</h2>
          <DataTable plain columns={["Subject", "What it covers"]} rows={SUBJECTS.map(([name, does]) => ({ key: name!, cells: [<strong key="n">{name}</strong>, does] }))} />
        </div>
      </section>
    </main>
  );
}
