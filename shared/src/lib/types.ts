/** Agencies and roles are lists the super admin adds to, so they are plain text. */
export type Agency = string;

export const COMPLAINT_TYPES = [
  "Long delay", "Asked for money", "Goods held", "Bad behaviour", "Papers or passport", "Something else",
] as const;
export type ComplaintType = (typeof COMPLAINT_TYPES)[number];

export const STATUSES = ["Pending", "In progress", "Waiting for user", "Resolved", "Closed", "Marked fake"] as const;
export type Status = (typeof STATUSES)[number];

export interface HistoryEntry { title: string; detail: string; at: string }
export interface Message { by: string; text: string; at: string }

/** What the person who filed the complaint is allowed to see. */
export interface Complaint {
  id: string;
  type: ComplaintType;
  agency: Agency;
  crossing: string;
  text: string;
  happenedOn: string;
  filedAt: string;
  gdNumber: string | null;
  file: string | null;
  status: Status;
  open: boolean;
  /** Who has it now, by name. */
  holder: string;
  withDirector: boolean;
  messages: Message[];
  history: HistoryEntry[];
}

/** Staff see more. The API must never send these fields to the user portal. */
export interface StaffComplaint extends Complaint {
  from: string;
  /** null when no officer has a login for this agency at this crossing. */
  officer: string | null;
  late: boolean;
  timeLeft: string;
  notes: Message[];
}

export interface User {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  cnicMasked: string;
}

/** Empty until the person is given a role. */
export type StaffRole = string;
export type Panel = "agency" | "director" | "admin";

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  agency: Agency | null;
  crossing: string | null;
  login: "Active" | "Invited" | "Off";
  /** What this role may do. Sent with the logged in person only. */
  can?: import("./permissions").Permission[];
  /** Designation, such as "Deputy Director". */
  title?: string;
  /** Set only when this person differs from their role. */
  own?: import("./permissions").Permission[];
  /** Comes from the role. */
  scope?: import("./permissions").Scope;
}

export type ActivityKind = "Login" | "Logout" | "User" | "Role" | "Password" | "Settings" | "Complaint";
export interface Activity { at: string; by: string; kind: ActivityKind; details: string }

export interface Crossing { name: string; province: string; neighbour: string }
