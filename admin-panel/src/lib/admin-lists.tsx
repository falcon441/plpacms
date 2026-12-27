import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@shared/lib/api";
import type { Crossing, Staff } from "@shared/lib/types";

const useLists = (on: boolean) => ({
  people: useQuery<Staff[]>(on ? "/staff/people" : null),
  crossings: useQuery<Crossing[]>(on ? "/staff/crossings" : null),
});
const Context = createContext<ReturnType<typeof useLists>>(null!);

/** Logins and crossings, shared by the side bar counts and the super admin's screens. Other panels never ask for them. */
export function AdminListsProvider({ on, children }: { on: boolean; children: ReactNode }) {
  return <Context.Provider value={useLists(on)}>{children}</Context.Provider>;
}
export const useAdminLists = () => useContext(Context);
