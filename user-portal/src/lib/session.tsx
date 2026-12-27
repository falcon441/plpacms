import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loading } from "@shared/components/content";
import { api } from "@shared/lib/api";
import type { User } from "@shared/lib/types";

interface Session { user: User | null; loading: boolean; setUser: (u: User | null) => void; logout: () => Promise<void> }
const Context = createContext<Session>(null!);
export const useSession = () => useContext(Context);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<User>("/me").then(setUser, () => setUser(null)).finally(() => setLoading(false)); }, []);
  const logout = async () => { await api("/logout", {}); setUser(null); };
  return <Context.Provider value={{ user, loading, setUser, logout }}>{children}</Context.Provider>;
}

/** Sends people without a session to `to`. The API checks again on every request. */
export function RequireUser({ to }: { to: string }) {
  const { user, loading } = useSession();
  const { pathname } = useLocation();
  if (loading) return <main className="shell py-14"><Loading /></main>;
  return user ? <Outlet /> : <Navigate to={to} replace state={{ from: pathname }} />;
}
