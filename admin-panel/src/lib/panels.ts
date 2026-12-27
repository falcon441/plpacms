import type { Permission } from "@shared/lib/permissions";
import type { Panel, Staff } from "@shared/lib/types";

/** One log in for all staff. The role on the login decides which of these a person gets. */
export const PANELS: Record<Panel, { title: string; home: string }> = {
  agency: { title: "Agency desk", home: "/agency" },
  director: { title: "Director’s office", home: "/director" },
  admin: { title: "System administration", home: "/admin" },
};

export const panelOf = (s: Staff): Panel => (s.scope === "admin" ? "admin" : s.scope === "crossing" ? "agency" : "director");
export const can = (s: Staff, p: Permission) => !!s.can?.includes(p);

/** Second line under the person's name in the side bar. */
export const scopeOf = (s: Staff) => (s.scope === "crossing" ? `${s.agency}, ${s.crossing}` : s.scope === "admin" ? "Full access" : s.role === "Managing Director" ? "All crossings" : s.role);
export const signatureOf = (s: Staff) => (s.role === "Managing Director" ? s.name : `${s.name}, ${s.role}`);
