import { COMPLAINT_TYPES, type ActivityKind, type Complaint, type Staff, type StaffComplaint } from "@shared/lib/types";
import { countWords, MAX_WORDS } from "../lib/words";
import { DEFAULT_ROLES, PERMISSIONS, type Permission, type Role } from "@shared/lib/permissions";
import { DAY, firstActivity, firstState, item, SAMPLE_CODE, type Item, type State } from "./data";

/**
 * Answers the screens' questions from sample data, inside the browser.
 * Nothing leaves this computer. In development the three apps share one data file (see shared/sample-store.ts). Passwords, CNIC numbers and photos are never kept.
 * When the backend is ready, set VITE_API_URL and this folder is no longer used (see shared/src/lib/api.ts).
 */
const KEY = "border-complaints-sample";
let state: State = (() => { try { return JSON.parse(sessionStorage.getItem(KEY)!) ?? firstState(); } catch { return firstState(); } })();
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage is off: it lasts until reload */ } };

/** Takes what the other apps have written. Who is logged in stays with this tab. */
async function pull() {
  try {
    const shared = (await (await fetch("/__sample")).json()) as State | null;
    if (shared) state = { ...shared, signedIn: state.signedIn, staffId: state.staffId };
  } catch { /* no dev server: this tab keeps its own data */ }
}
async function push() {
  try {
    await fetch("/__sample", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...state, signedIn: false, staffId: null }) });
  } catch { /* as above */ }
}

export class SampleError extends Error {
  constructor(message: string, public status = 400, public field?: string) { super(message); }
}
function need(ok: unknown, message: string, field?: string, status = 400): asserts ok {
  if (!ok) throw new SampleError(message, status, field);
}

type Body = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const now = () => new Date().toISOString();
const isOpen = (c: Item) => c.status !== "Closed" && c.status !== "Marked fake";
const activity = () => (state.activity ??= firstActivity());
const record = (kind: ActivityKind, details: string, by = state.staffId ?? "") => { activity().unshift({ at: now(), by, kind, details }); };
const roles = (): Role[] => state.roles ?? DEFAULT_ROLES;
const agencies = () => state.agencies ?? ["FIA", "Customs", "ANF", "NLC"];
const roleOf = (s: Staff) => roles().find((r) => r.name === s.role);
const canOf = (s: Staff): Permission[] => s.own ?? roleOf(s)?.can ?? [];
const view = (s: Staff) => ({ ...s, scope: roleOf(s)?.scope });
/** The agency as already listed, or added to the list when it is new. */
function agencyNamed(name: string) {
  const known = agencies().find((a) => a.toLowerCase() === name.toLowerCase());
  if (known) return known;
  state.agencies = [...agencies(), name];
  record("Settings", `Added the agency ${name}`);
  return name;
}

/** Name, designation, role and desk, as typed in the user form. */
function person(b: Body) {
  const role = roles().find((r) => r.name === b.role);
  need(text(b.name), "Write the full name.", "name");
  need(role, "Choose a role.", "role");
  if (role.scope === "admin") need(state.staff.find((x) => x.id === state.staffId)?.role === "Super admin", "Only the super admin can do this.", undefined, 403);
  const desk = role.scope === "crossing";
  need(!desk || text(b.agency), "Write the agency name.", "agency");
  need(!desk || text(b.crossing), "Choose a crossing.", "crossing");
  return { name: text(b.name), title: text(b.title), role: role.name, agency: desk ? agencyNamed(text(b.agency)) : null, crossing: desk ? text(b.crossing) : null };
}
/** Ticks that differ from the role. Only the super admin sets them; anything else sent is ignored. */
function setTicks(s: Staff, can: unknown) {
  const scope = roleOf(s)?.scope;
  if (can === undefined || me().role !== "Super admin" || !scope || scope === "admin") return;
  const before = canOf(s).join();
  if (Array.isArray(can)) s.own = PERMISSIONS.filter((p) => (p.scopes as readonly string[]).includes(scope) && can.includes(p.key)).map((p) => p.key);
  else delete s.own;
  if (canOf(s).join() !== before) record("Role", `Changed permissions for ${s.name}`);
}
const officerFor = (c: Item) => {
  const desk = state.staff.filter((s) => roleOf(s)?.scope === "crossing" && s.agency === c.agency && s.crossing === c.crossing && s.login !== "Off");
  return desk.find((s) => canOf(s).includes("reply")) ?? desk[0];
};
const log = (c: Item, title: string, detail: string) => c.history.push({ title, detail, at: now() });

/** The person who filed it: no staff comments and no day counts. */
function userView(c: Item): Complaint {
  const withDirector = (c.late || c.aboutOfficer) && isOpen(c);
  return {
    id: c.id, type: c.type, agency: c.agency, crossing: c.crossing, text: c.text, happenedOn: c.happenedOn, filedAt: c.filedAt, gdNumber: c.gdNumber, file: c.file,
    status: c.status, open: isOpen(c), withDirector, messages: [...c.messages],
    holder: withDirector ? "the Managing Director’s office" : officerFor(c)?.name ?? `the ${c.agency} officer`,
    history: c.history.map((h) => (h.title.startsWith("No reply in") ? { ...h, title: "Moved up", detail: "The Managing Director’s office has it now" } : h)),
  };
}
function staffView(c: Item): StaffComplaint {
  const officer = officerFor(c)?.name ?? null;
  const days = Math.max(1, Math.ceil(3 - (Date.now() - Date.parse(c.filedAt)) / DAY));
  const late = c.late && isOpen(c) && c.status !== "Resolved";
  const timeLeft = c.status === "Waiting for user" ? "Paused" : c.status === "Resolved" ? "Answered" : c.status === "Closed" ? "Closed" : c.status === "Marked fake" ? "Fake" : late ? "Late" : c.replied ? "Replied" : `${days} ${days === 1 ? "day" : "days"}`;
  return { ...userView(c), history: [...c.history], from: c.from, officer, late, timeLeft, notes: [...c.notes], holder: late || c.aboutOfficer ? "Managing Director" : officer ?? "" };
}

const maySee = (s: Staff, c: Item) => roleOf(s)?.scope !== "crossing" || (c.agency === s.agency && c.crossing === s.crossing && !c.aboutOfficer);
const user = () => { need(state.signedIn, "Log in first.", undefined, 401); return state.user; };
const staff = () => { const s = state.staff.find((x) => x.id === state.staffId && x.login !== "Off"); need(s, "Log in first.", undefined, 401); return s; };
const me = () => { const s = staff(); return { ...view(s), can: canOf(s) }; };
const allowed = (p: Permission) => { const s = me(); need(s.can.includes(p), "Your role cannot do this. Ask the super admin.", undefined, 403); return s; };
const superAdmin = () => { need(staff().role === "Super admin", "Only the super admin can do this.", undefined, 403); };
const mine = (id: string) => { user(); const c = state.items.find((x) => x.id === id && x.mine); need(c, "We could not find this complaint.", undefined, 404); return c; };
const seen = (id: string) => { const s = staff(); const c = state.items.find((x) => x.id === id && maySee(s, x)); need(c, "We could not find this complaint.", undefined, 404); return c; };

const ACTIONS: Record<string, (c: Item, by: string) => void> = {
  start(c) { c.status = "In progress"; log(c, "Opened by the officer", "Status changed to In progress"); },
  ask(c, by) { c.status = "Waiting for user"; c.replied = true; c.late = false; c.messages.push({ by, text: "Please send a photo of your entry slip or related paper.", at: now() }); log(c, "Document requested", "Waiting for the user"); },
  resolve(c, by) { c.status = "Resolved"; c.replied = true; c.messages.push({ by, text: "We have checked this and resolved it. Please confirm.", at: now() }); log(c, "Resolved by the officer", "Waiting for the user to confirm"); },
  fake(c, by) { c.status = "Marked fake"; log(c, "Marked as fake", "By " + by); },
};

type Handler = (body: Body, id: string) => unknown;
const routes: Record<string, Handler> = {
  "POST /register/send-code": (b) => { need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(b.email)), "Write a full email address.", "email"); return { testCode: SAMPLE_CODE }; },
  "POST /register/verify-code": (b) => { need(text(b.code) === SAMPLE_CODE, "That code is not right. Check the email and try again.", "code"); return { emailToken: text(b.email) }; },
  "POST /register": (b) => {
    need(/^03\d{9}$/.test(text(b.mobile)), "Write the 11 digit mobile number, like 03001234567.", "mobile");
    const d = text(b.cnic).replace(/\D/g, "");
    need(d.length === 13, "A CNIC has 13 digits.", "cnic");
    need(b.captcha, "Tick the box to show you are not a robot.", "captcha");
    // A new person on this sample does not inherit the last one's complaints.
    state.items.forEach((c) => (c.mine = false));
    state.user = { firstName: text(b.firstName), lastName: text(b.lastName), email: text(b.emailToken), mobile: text(b.mobile), cnicMasked: `${d.slice(0, 5)}*****${d.slice(10)}` };
    state.signedIn = true;
    return state.user;
  },
  "POST /login": (b) => { need(text(b.email) && b.password, "Email or password is not right.", undefined, 401); state.signedIn = true; return state.user; },
  "POST /logout": () => { state.signedIn = false; return {}; },
  /** Open to anyone who types the number, so it gives the status only, never what was written. */
  "POST /track": (b) => {
    const digits = (v: string) => v.replace(/\D/g, "").replace(/^92/, "0");
    const found = digits(text(b.phone)) === digits(state.user.mobile) ? state.items.filter((c) => c.mine) : [];
    return found.map(userView).reverse().map(({ id, type, agency, crossing, filedAt, status }) => ({ id, type, agency, crossing, filedAt, status }));
  },
  "GET /me": user,
  "GET /crossings": () => { user(); return state.crossings.map((c) => c.name); },
  "GET /complaints": () => { user(); return state.items.filter((c) => c.mine).map(userView).reverse(); },
  "GET /complaints/:id": (_, id) => userView(mine(id)),
  "POST /complaints": (b) => {
    const u = user();
    const old = state.items.find((c) => c.mine && isOpen(c));
    need(!old, `You already have an open complaint, ${old?.id}. Close it first.`, undefined, 409);
    const agency = agencies().find((a) => a === b.agency), type = COMPLAINT_TYPES.find((t) => t === b.type);
    need(text(b.crossing), "Choose a crossing.", "crossing"); need(agency, "Choose an agency.", "agency"); need(type, "Choose a type.", "type");
    need(text(b.text).length >= 10, "Say a little more about what happened.", "text");
    need(countWords(text(b.text)) <= MAX_WORDS, `Keep it to ${MAX_WORDS} words.`, "text");
    need(b.captcha, "Tick the box to show you are not a robot.", "captcha");
    state.nextNo += 1;
    const c = item(String(state.nextNo).padStart(4, "0"), `${u.firstName} ${u.lastName}`, text(b.crossing), agency, type, text(b.text), 0, "Pending", {
      mine: true, happenedOn: new Date(text(b.happenedOn) + "T12:00").toISOString(), gdNumber: text(b.gdNumber) || null, file: text(b.file) || null, aboutOfficer: b.aboutOfficer === true,
    });
    if (c.aboutOfficer) c.history[1] = { title: "Sent to the Managing Director’s office", detail: "The complaint is about an officer", at: c.filedAt };
    state.items.push(c);
    return userView(c);
  },
  "POST /complaints/:id/messages": (b, id) => { const c = mine(id); c.messages.push({ by: c.from, text: text(b.text), at: now() }); return userView(c); },
  "POST /complaints/:id/document": (b, id) => {
    const c = mine(id);
    c.file = text(b.file); c.status = "In progress"; c.messages.push({ by: c.from, text: `I have added ${c.file}.`, at: now() }); log(c, "Document added", "Back with the officer");
    return userView(c);
  },
  "POST /complaints/:id/confirm": (b, id) => {
    const c = mine(id);
    if (b.fixed) { c.status = "Closed"; log(c, "Closed", "Confirmed by the user"); } else { c.status = "In progress"; log(c, "Reopened", "The user said it is not fixed"); }
    return userView(c);
  },
  /** Only so the "your turn" screens can be seen without a backend. */
  "POST /complaints/:id/sample-reply": (b, id) => { const c = mine(id); ACTIONS[b.action === "resolve" ? "resolve" : "ask"](c, officerFor(c)?.name ?? `${c.agency} officer`); return userView(c); },

  "POST /staff/login": (b) => {
    const s = state.staff.find((x) => x.email === text(b.email).toLowerCase());
    need(s && b.password, "Email or password is not right.", undefined, 401);
    need(s.login !== "Off", "This login is turned off. Ask the super admin.", undefined, 403);
    need(roleOf(s), "Your login has no role yet. Ask the super admin.", undefined, 403);
    state.staffId = s.id;
    record("Login", "Signed in");
    return me();
  },
  "POST /staff/logout": () => { if (state.staffId) record("Logout", "Signed out"); state.staffId = null; return {}; },
  "GET /staff/me": me,
  "GET /agencies": () => agencies(),
  "POST /staff/agencies": (b) => {
    allowed("crossings");
    const name = text(b.name);
    need(name, "Write the name of the agency.", "agency");
    need(!agencies().some((a) => a.toLowerCase() === name.toLowerCase()), `${name} is already in the list.`, "agency", 409);
    state.agencies = [...agencies(), name];
    record("Settings", `Added the agency ${name}`);
    return state.agencies;
  },
  "POST /staff/agencies/remove": (b) => {
    allowed("crossings");
    need(!state.staff.some((s) => s.agency === b.name) && !state.items.some((c) => c.agency === b.name), `${b.name} has users or complaints, so it cannot be removed.`);
    state.agencies = agencies().filter((a) => a !== b.name);
    record("Settings", `Removed the agency ${b.name}`);
    return state.agencies;
  },
  "POST /staff/crossings/remove": (b) => {
    allowed("crossings");
    need(!state.staff.some((s) => s.crossing === b.name) && !state.items.some((c) => c.crossing === b.name), `${b.name} has users or complaints, so it cannot be removed.`);
    state.crossings = state.crossings.filter((c) => c.name !== b.name);
    record("Settings", `Removed the crossing ${b.name}`);
    return state.crossings;
  },
  "GET /staff/roles": () => { staff(); return roles(); },
  "POST /staff/roles": (b) => { superAdmin(); state.roles = b.roles as Role[]; record("Role", "Changed role permissions"); return state.roles; },
  "POST /staff/roles/reset": () => {
    superAdmin();
    state.roles = [...DEFAULT_ROLES, ...roles().filter((r) => !r.builtIn)];
    record("Role", "Restored the default permissions");
    return state.roles;
  },
  "POST /staff/roles/add": (b) => {
    superAdmin();
    const name = text(b.name);
    need(name, "Write the name of the role.", "name");
    need(!roles().some((r) => r.name.toLowerCase() === name.toLowerCase()), `${name} is already a role.`, "name", 409);
    const scope = b.scope === "crossing" ? "crossing" : "all";
    // Only what makes sense for this kind of role is kept.
    const can = PERMISSIONS.filter((p) => (p.scopes as readonly string[]).includes(scope) && (b.can as string[]).includes(p.key)).map((p) => p.key);
    state.roles = [...roles(), { name, scope, can }];
    record("Role", `Added the role ${name}`);
    return state.roles;
  },
  "POST /staff/roles/remove": (b) => {
    superAdmin();
    need(!state.staff.some((s) => s.role === b.name), "Someone still has this role. Change their role first.");
    state.roles = roles().filter((r) => r.builtIn || r.name !== b.name);
    return state.roles;
  },
  "POST /staff/set-password": () => ({}),
  "GET /staff/complaints": () => { const s = staff(); return state.items.filter((c) => maySee(s, c)).map(staffView).reverse(); },
  "GET /staff/complaints/:id": (_, id) => staffView(seen(id)),
  "POST /staff/complaints/:id/messages": (b, id) => {
    allowed("reply");
    const c = seen(id);
    c.messages.push({ by: staff().name, text: text(b.text), at: now() }); c.replied = true;
    record("Complaint", `${c.id}: replied to the user`);
    if (c.status === "Pending") { c.status = "In progress"; log(c, "Opened by the officer", "First reply sent"); }
    return staffView(c);
  },
  "POST /staff/complaints/:id/action": (b, id) => { allowed("reply"); const c = seen(id); ACTIONS[text(b.action)]?.(c, staff().name); record("Complaint", `${c.id}: ${c.status}`); return staffView(c); },
  "POST /staff/complaints/:id/notes": (b, id) => {
    const s = allowed("comment"), c = seen(id);
    c.notes.push({ by: s.scope === "crossing" ? `${s.name}, ${s.agency}` : s.role === "Managing Director" ? s.name : `${s.name}, ${s.role}`, text: text(b.text), at: now() });
    record("Complaint", `${c.id}: wrote a staff comment`);
    return staffView(c);
  },
  "GET /staff/people": () => { staff(); return state.staff.map(view); },
  "GET /staff/crossings": () => { staff(); return state.crossings; },
  "POST /staff/people": (b) => {
    allowed("people");
    const email = text(b.email).toLowerCase();
    need(!state.staff.some((s) => s.email === email), "This email already has a login.", "email", 409);
    need(typeof b.password === "string" && b.password.length >= 8, "Use at least 8 characters.", "password");
    const s: Staff = { id: email, email, ...person(b), login: b.active ? "Active" : "Off" };
    state.staff.push(s);
    record("User", `Created a login for ${s.name} (${s.role})`);
    setTicks(s, b.can);
    return view(s);
  },
  "POST /staff/people/update": (b) => {
    const by = allowed("people");
    const s = state.staff.find((x) => x.id === b.id);
    need(s, "We could not find this person.", undefined, 404);
    need(s.id !== by.id, "You cannot change your own login.");
    if (roleOf(s)?.scope === "admin") superAdmin();
    const next = person(b);
    // Their own ticks belonged to the old role.
    if (next.role !== s.role) delete s.own;
    Object.assign(s, next, { login: b.active ? "Active" : "Off" });
    record("User", `Changed ${s.name}: ${s.role}${b.active ? "" : ", turned off"}`);
    setTicks(s, b.can);
    return view(s);
  },
  /** The sample never keeps passwords, so this only checks it. The backend stores a hash. */
  "POST /staff/people/password": (b) => {
    superAdmin();
    const s = state.staff.find((x) => x.id === b.id);
    need(s, "We could not find this person.", undefined, 404);
    need(typeof b.password === "string" && b.password.length >= 8, "Use at least 8 characters.", "password");
    record("Password", `Set a new password for ${s.name}`);
    return {};
  },
  "GET /staff/activity": () => { superAdmin(); return activity(); },
  "POST /sample/reset": () => { superAdmin(); state = { ...firstState(), staffId: state.staffId }; return {}; },
  "POST /staff/crossings": (b) => {
    allowed("crossings");
    const name = text(b.name);
    need(!state.crossings.some((c) => c.name.toLowerCase() === name.toLowerCase()), `${name} is already in the list.`, "name", 409);
    state.crossings.push({ name, province: text(b.province), neighbour: text(b.neighbour) });
    state.crossings.sort((x, y) => x.name.localeCompare(y.name));
    record("Settings", `Added the crossing ${name}`);
    return state.crossings;
  },
};

/** One request at a time, so two of them never overwrite each other's changes. */
let queue: Promise<unknown> = Promise.resolve();
export function sampleApi(path: string, method: string, body: Body): Promise<unknown> {
  const next = queue.then(() => answer(path, method, body));
  queue = next.catch(() => {});
  return next;
}

async function answer(path: string, method: string, body: Body): Promise<unknown> {
  await new Promise((r) => setTimeout(r, method === "GET" ? 40 : 250));
  for (const [route, handler] of Object.entries(routes)) {
    const [verb, pattern] = route.split(" ");
    const m = verb === method && new RegExp("^" + pattern.replace(":id", "([^/]+)") + "$").exec(path);
    if (!m) continue;
    await pull();
    const out = handler(body, m[1] ? decodeURIComponent(m[1]) : "");
    save();
    if (method !== "GET") await push();
    return structuredClone(out);
  }
  throw new SampleError("Not found.", 404);
}
