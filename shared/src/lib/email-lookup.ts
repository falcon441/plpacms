import { useState, type FormEvent } from "react";
import { PORTAL_URL } from "@shared/lib/env";

/** An email box: says what is wrong with the address, and opens the tickets for it. */
export function useEmailLookup() {
  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState("");

  const type = (typed: string) => { setEmail(typed); setProblem(""); };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return setProblem("Write a full email address, like name@example.com.");
    // The address goes after "#", which the browser never sends to a server.
    window.location.assign(`${PORTAL_URL}/track#${encodeURIComponent(value)}`);
  };

  return { email, problem, type, submit };
}
