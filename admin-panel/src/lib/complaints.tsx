import { createContext, useContext, type ReactNode } from "react";
import { useQuery, type ApiError } from "@shared/lib/api";
import type { StaffComplaint } from "@shared/lib/types";

interface Value { items: StaffComplaint[] | null; error: ApiError | null; reload: () => Promise<void> }
const Context = createContext<Value>(null!);

/** One list for the side bar and the screens. The API only sends what this login may see. */
export function ComplaintsProvider({ children }: { children: ReactNode }) {
  const { data, error, reload } = useQuery<StaffComplaint[]>("/staff/complaints");
  return <Context.Provider value={{ items: data, error, reload }}>{children}</Context.Provider>;
}
export const useComplaints = () => useContext(Context);
