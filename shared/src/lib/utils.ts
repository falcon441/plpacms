import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const initials = (name: string) =>
  name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

const dayYear = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const formatDayYear = (iso: string) => dayYear.format(new Date(iso));
export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatDayTime = (iso: string) =>
  `${day.format(new Date(iso))}, ${time.format(new Date(iso)).toLowerCase()}`;

/** Numbers only. A pasted +92 or 92 in front of a mobile number becomes 0. */
export const mobileDigits = (value: string) => value.trim().replace(/^\+?92/, "0").replace(/\D/g, "").slice(0, 11);
export const cnicDigits = (value: string) => value.replace(/\D/g, "").slice(0, 13);
