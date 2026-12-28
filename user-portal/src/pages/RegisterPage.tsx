import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Captcha, Field, FilePicker, FormError, TwoColumns } from "@shared/components/form";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { api, ApiError, REAL_REGISTRATION, useAction } from "@shared/lib/api";
import type { User } from "@shared/lib/types";
import { cnicDigits, mobileDigits } from "@shared/lib/utils";
import { EmailCheck } from "@/components/EmailCheck";
import { FlowLayout } from "@/layouts/FlowLayout";
import { useSession } from "@/lib/session";

export function RegisterPage() {
  const navigate = useNavigate();
  const { setUser } = useSession();
  const [firstName, setFirstName] = useState("");
  const [cnic, setCnic] = useState("");
  const [mobile, setMobile] = useState("");
  const [emailToken, setEmailToken] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState<"approved" | "review">();
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const { busy, error, run, setError } = useAction();
  const of = (...fields: string[]) => (error?.field && fields.includes(error.field) ? error.message : undefined);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    void run(async () => {
      if (!emailToken) throw new ApiError("Send the code to your email, then type it here and press Verify.", 400, "email");
      if (f.password !== f.password2) throw new ApiError("The two passwords are not the same.", 400, "password2");
      if (!front || !back) throw new ApiError("Add both PDF files, front and back.", 400, "cnicPhotos");
      const values = { firstName, lastName: f.lastName!, password: f.password!, password2: f.password2!, mobile, cnic, emailToken, captcha };
      if (!REAL_REGISTRATION) {
        // Sample data only needs the file names.
        const user = await api<User>("/register", { ...values, cnicFront: front.name, cnicBack: back.name });
        navigate("/complaints/new", { replace: true, state: { justRegistered: true } });
        setUser(user);
        return;
      }
      const form = new FormData();
      Object.entries(values).forEach(([key, value]) => form.set(key, value));
      form.set("cnicFront", front);
      form.set("cnicBack", back);
      const user = await api<User & { status: "approved" | "review" }>("/register", form);
      setDone(user.status);
    }).then((ok) => {
      // A captcha token works once, so every failed try needs a new one.
      if (!ok) { setCaptcha(""); setTries((n) => n + 1); }
    });
  };

  if (done) return (
    <FlowLayout photo="torkham" note={<><h3>What happens next</h3><p>Filing a complaint from this account opens soon.</p></>}>
      <div role="status" className="grid gap-3">
        <h1 className="text-[34px]">You are registered</h1>
        <p>{done === "approved" ? "Your CNIC details matched the files you sent." : "A person will check your CNIC files. Your account is waiting for that review."}</p>
      </div>
    </FlowLayout>
  );

  return (
    <FlowLayout photo="torkham" note={<><h3>Keep these with you</h3><p>Your CNIC, your phone, and an email you can open now.</p></>}>
      <form onSubmit={submit} className="grid gap-[22px]">
        <div className="grid gap-1.5"><h1 className="text-[34px]">Register</h1><p className="text-muted-foreground">You do this once. After it, you can file your complaint.</p></div>
        <TwoColumns>
          <Field label="First name" error={of("firstName")}>{(a) => <Input {...a} required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />}</Field>
          <Field label="Last name" error={of("lastName")}>{(a) => <Input {...a} name="lastName" required autoComplete="family-name" />}</Field>
        </TwoColumns>
        <EmailCheck firstName={firstName} error={of("email")} onVerified={(token) => { setEmailToken(token); if (token && error?.field === "email") setError(null); }} />
        <TwoColumns>
          <Field label="Password" error={of("password")}>{(a) => <Input {...a} name="password" type="password" required minLength={8} autoComplete="new-password" />}</Field>
          <Field label="Password again" error={of("password2")}>{(a) => <Input {...a} name="password2" type="password" required autoComplete="new-password" />}</Field>
        </TwoColumns>
        <TwoColumns>
          <Field label="Mobile number" error={of("mobile")}>{(a) => <Input {...a} name="mobile" type="tel" inputMode="numeric" required autoComplete="tel" placeholder="03001234567" value={mobile} onChange={(e) => setMobile(mobileDigits(e.target.value))} />}</Field>
          <Field label="CNIC number" error={of("cnic")}>{(a) => <Input {...a} inputMode="numeric" required placeholder="13 digits, without dashes" value={cnic} onChange={(e) => setCnic(cnicDigits(e.target.value))} />}</Field>
        </TwoColumns>
        <div className="grid gap-2">
          <TwoColumns><FilePicker label="CNIC front (PDF, up to 2 MB)" accept="application/pdf" button="Choose PDF" none="No file yet" maxMb={2} onPick={setFront} /><FilePicker label="CNIC back (PDF, up to 2 MB)" accept="application/pdf" button="Choose PDF" none="No file yet" maxMb={2} onPick={setBack} /></TwoColumns>
          <FormError>{!(front && back) && of("cnicPhotos")}</FormError>
        </div>
        <div><Captcha key={tries} onChange={setCaptcha} /><FormError>{of("captcha")}</FormError></div>
        {error && !error.field && <FormError>{error.message}</FormError>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Checking…" : "Register"}</Button>
      </form>
    </FlowLayout>
  );
}
