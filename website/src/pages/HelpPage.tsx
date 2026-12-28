const ANSWERS = [
  ["What do I need to file a complaint?", "Your CNIC, an email you can open, your mobile number and the date it happened."],
  ["How long does it take to file?", "About ten minutes."],
  ["Can I file two complaints at the same time?", "No. You can file a new one after the open one is closed."],
  ["The email code did not come", "Look in your spam folder. If it is not there, ask for a new one. A code stops working after 10 minutes."],
  ["My CNIC was not confirmed", "The number and the name have to match your card exactly. Check the spelling, then try again. If it still fails, the record may need to be corrected at an identity card registration office."],
  ["I lost my complaint ID", "Log in with your email and password. The ID is next to your complaint."],
  ["Nobody has replied yet", "You do not need to file again. If there is no reply in 3 days, the complaint moves up to the Managing Director’s office by itself, and we email you."],
  ["I want to complain about one particular officer", "Say so in the form. That complaint goes to the Managing Director’s office, not to the officer."],
  ["I have no account", "You get one while filing your first complaint. There is no separate sign-up."],
];

export function HelpPage() {
  return (
    <main className="shell grid gap-4 pt-8 pb-10">
      <h1>Help</h1>
      <div className="grid gap-x-12 gap-y-6 pt-1 md:grid-cols-2">
        {ANSWERS.map(([q, a]) => <section key={q} className="grid content-start gap-1.5"><h3>{q}</h3><p>{a}</p></section>)}
      </div>
      <section className="grid gap-3.5 bg-muted px-[22px] py-5"><h3>Still stuck?</h3><p className="text-muted-foreground">Put the helpline number, email and office hours here before launch.</p></section>
    </main>
  );
}
