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

/** 1234512345671 -> 12345-1234567-1 */
export const formatCnic = (value: string) => {
  const d = value.replace(/\D/g, "").slice(0, 13);
  return d.slice(0, 5) + (d.length > 5 ? "-" + d.slice(5, 12) : "") + (d.length > 12 ? "-" + d.slice(12) : "");
};
