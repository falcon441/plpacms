import { COMPLAINT_TYPES } from "@shared/lib/types";

/** The two answers given on the website, kept until the complaint form opens. */
export interface Draft { agency: string; type: string }
const KEY = "complaint-draft";

export function saveDraft(params: URLSearchParams) {
  const pick = (name: string, allowed: readonly string[]) => { const v = params.get(name) ?? ""; return allowed.includes(v) ? v : ""; };
  try { sessionStorage.setItem(KEY, JSON.stringify({ agency: (params.get("agency") ?? "").slice(0, 60), type: pick("type", COMPLAINT_TYPES) })); } catch { /* storage is off: the form just opens empty */ }
}
export function readDraft(): Draft {
  try { return { agency: "", type: "", ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") }; } catch { return { agency: "", type: "" }; }
}
export const clearDraft = () => { try { sessionStorage.removeItem(KEY); } catch { /* nothing to clear */ } };
