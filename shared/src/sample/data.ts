import type { Role } from "@shared/lib/permissions";
import type { Agency, ComplaintType, Crossing, Message, Staff, StaffRole, Status, User, Activity } from "@shared/lib/types";

/**
 * Made-up data that fills the screens. There is no backend and no database behind this front end yet.
 * Names, IDs and addresses are examples.
 */
export const DAY = 86_400_000;
export const SAMPLE_CODE = "482915";
export const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();

export interface Entry { title: string; detail: string; at: string }
export interface Item {
  id: string; mine: boolean; from: string; crossing: string; agency: Agency; type: ComplaintType; text: string;
  happenedOn: string; filedAt: string; gdNumber: string | null; file: string | null;
  status: Status; late: boolean; aboutOfficer: boolean; replied: boolean;
  messages: Message[]; notes: Message[]; history: Entry[];
}
export interface State { signedIn: boolean; staffId: string | null; user: User; crossings: Crossing[]; staff: Staff[]; items: Item[]; nextNo: number; roles?: Role[]; agencies?: string[]; activity?: Activity[] }

const person = (name: string, email: string, role: StaffRole, agency: Agency | null = null, crossing: string | null = null): Staff =>
  ({ id: email, name, email: email + "@example.gov.pk", role, agency, crossing, login: "Active" });

export const item = (no: string, from: string, crossing: string, agency: Agency, type: ComplaintType, text: string, days: number, status: Status, more: Partial<Item> = {}): Item => ({
  id: "CMS-2026-" + no, mine: false, from, crossing, agency, type, text, happenedOn: ago(days), filedAt: ago(days), gdNumber: null, file: null,
  status, late: false, aboutOfficer: false, replied: false, messages: [{ by: from, text, at: ago(days) }], notes: [],
  history: [{ title: "Received", detail: "Filed by the user", at: ago(days) }, { title: "Sent to the officer", detail: "Alert in the panel and by email", at: ago(days) }],
  ...more,
});

const late = (days: number, opened = false): Partial<Item> => ({
  late: true,
  history: [
    { title: "Received", detail: "Filed by the user", at: ago(days) }, { title: "Sent to the officer", detail: "Alert in the panel and by email", at: ago(days) },
    ...(opened ? [{ title: "Opened by the officer", detail: "Status changed to In progress", at: ago(days - 1) }] : []),
    { title: "No reply in 3 days", detail: "Moved to the Managing Director", at: ago(days - 3) },
  ],
});

export const firstState = (): State => ({
  signedIn: false, staffId: null, nextNo: 162,
  user: { firstName: "Bilal", lastName: "Ahmed", email: "bilal@example.com", mobile: "0300 0000000", cnicMasked: "00000-*****00-0" },
  crossings: [
    { name: "Chaman", province: "Balochistan", neighbour: "Afghanistan" }, { name: "Gabd", province: "Balochistan", neighbour: "Iran" },
    { name: "Sost", province: "Gilgit-Baltistan", neighbour: "China" }, { name: "Taftan", province: "Balochistan", neighbour: "Iran" },
    { name: "Torkham", province: "Khyber Pakhtunkhwa", neighbour: "Afghanistan" },
  ],
  staff: [
    person("Managing Director", "md", "Managing Director"), person("Ayesha Malik", "ayesha", "Deputy"), person("Tariq Shah", "tariq", "Deputy"),
    person("Kamran Ali", "kamran", "Agency officer", "FIA", "Sost"), person("Sana Khan", "sana", "Agency officer", "Customs", "Torkham"),
    person("Omar Baloch", "omar", "Agency officer", "Customs", "Chaman"), person("Hina Raza", "hina", "Agency officer", "FIA", "Taftan"),
    person("Super admin", "admin", "Super admin"),
  ],
  items: [
    item("0118", "Zahid Shah", "Torkham", "Customs", "Goods held", "My fruit was held without a written reason.", 6, "In progress", {
      ...late(6, true), notes: [{ by: "Ayesha Malik, Deputy", text: "The goods are fruit. They will spoil if this waits.", at: ago(3) }, { by: "Sana Khan, Customs", text: "The lab result is pending. I have asked for it again.", at: ago(2) }],
    }),
    item("0131", "Gul Bano", "Sost", "FIA", "Bad behaviour", "My passport was kept at the counter overnight.", 4, "In progress", late(4)),
    item("0144", "Faisal Wazir", "Torkham", "Customs", "Long delay", "The counter closed at noon without notice.", 2, "Waiting for user", { replied: true }),
    item("0150", "Rashid Mir", "Sost", "FIA", "Asked for money", "I was asked to pay for a form that is free.", 1.1, "In progress"),
    item("0158", "Saleem Jan", "Gabd", "FIA", "Papers or passport", "My birth date is wrong on the entry record.", 0.2, "Pending"),
    item("0159", "Nadia Noor", "Taftan", "FIA", "Bad behaviour", "The officer shouted at us in front of the family.", 0.15, "Pending"),
    item("0160", "Dawood Khan", "Chaman", "Customs", "Goods held", "A truck of medicine is still waiting after two days.", 0.1, "Pending"),
    item("0161", "Imran Afridi", "Torkham", "Customs", "Asked for money", "An extra fee was asked for a stamp.", 0.05, "Pending"),
    item("0162", "Bilal Ahmed", "Sost", "FIA", "Long delay", "I waited 6 hours at the counter. Nobody explained the delay.", 0.02, "Pending"),
  ],
});

/** A little history so the activity page is not empty. */
export const firstActivity = (): Activity[] => [
  { at: ago(0.02), by: "kamran", kind: "Logout", details: "Signed out" },
  { at: ago(0.05), by: "kamran", kind: "Complaint", details: "CMS-2026-0150: replied to the user" },
  { at: ago(0.1), by: "kamran", kind: "Login", details: "Signed in" },
  { at: ago(1), by: "ayesha", kind: "Complaint", details: "CMS-2026-0118: wrote a staff comment" },
  { at: ago(1.1), by: "ayesha", kind: "Login", details: "Signed in" },
  { at: ago(3), by: "admin", kind: "User", details: "Created a login for Hina Raza" },
];
