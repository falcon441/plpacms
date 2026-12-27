import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@shared/lib/api";
import type { Staff } from "@shared/lib/types";

interface Session { staff: Staff | null; loading: boolean; setStaff: (s: Staff | null) => void; logout: () => Promise<void> }
const Context = createContext<Session>(null!);
export const useSession = () => useContext(Context);
/** Only for screens behind the log in, where somebody is always there. */
export const useStaff = () => useContext(Context).staff!;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<Staff>("/staff/me").then(setStaff, () => setStaff(null)).finally(() => setLoading(false)); }, []);
  const logout = async () => { await api("/staff/logout", {}); setStaff(null); };
  return <Context.Provider value={{ staff, loading, setStaff, logout }}>{children}</Context.Provider>;
}
