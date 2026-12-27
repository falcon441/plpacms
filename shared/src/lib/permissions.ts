/** Which complaints a role sees. It also decides which panel the person gets. */
export type Scope = "crossing" | "all" | "admin";

/** What the super admin can switch on and off. `scopes` lists the kinds of role it makes sense for. */
export const PERMISSIONS = [
  { key: "overview", group: "Pages", label: "Overview", scopes: ["all"] },
  { key: "people", group: "Pages", label: "Users and logins", scopes: ["crossing", "all", "admin"] },
  { key: "crossings", group: "Pages", label: "Crossings and agencies", scopes: ["crossing", "all", "admin"] },
  { key: "reply", group: "Work", label: "Reply, ask for a paper, change the status", scopes: ["crossing"] },
  { key: "comment", group: "Work", label: "Write a staff comment", scopes: ["crossing", "all"] },
] as const satisfies readonly { key: string; group: string; label: string; scopes: readonly Scope[] }[];

export type Permission = (typeof PERMISSIONS)[number]["key"];

export interface Role {
  name: string;
  scope: Scope;
  can: Permission[];
  /** Comes with the system, so it cannot be removed. */
  builtIn?: boolean;
}

export const DEFAULT_ROLES: Role[] = [
  { name: "Agency officer", scope: "crossing", can: ["reply", "comment"], builtIn: true },
  { name: "Managing Director", scope: "all", can: ["overview", "comment"], builtIn: true },
  { name: "Deputy", scope: "all", can: ["overview", "comment"], builtIn: true },
  { name: "Super admin", scope: "admin", can: ["people", "crossings"], builtIn: true },
];
