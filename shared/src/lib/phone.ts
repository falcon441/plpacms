import { useState, type FormEvent } from "react";
import { PORTAL_URL } from "@shared/lib/env";

/** An 11 digit mobile number box: says what is wrong with it, and opens the tickets for it. */
export function usePhoneLookup() {
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState("");

  const type = (typed: string) => {
    // Spaces and dashes are dropped, and +92 is read as 0, so a pasted number still works.
    const value = typed.replace(/[\s-]/g, "").replace(/^\+92/, "0");
    const digits = /^[0-9]*$/.test(value);
    if (digits && value.length > 11) return setProblem("A mobile number has 11 digits, no more.");
    setPhone(value);
    setProblem(!digits ? "Use numbers only, no letters." : value.length > 1 && !value.startsWith("03") ? "A mobile number starts with 03." : "");
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!/^03[0-9]{9}$/.test(phone)) return setProblem(problem || "Write all 11 digits, like 03001234567.");
    // The number goes after "#", which the browser never sends to a server.
    window.location.assign(`${PORTAL_URL}/track#${phone}`);
  };

  return { phone, problem, type, submit };
}
