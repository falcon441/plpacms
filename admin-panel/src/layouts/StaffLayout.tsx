import { Logo } from "@shared/components/site";
import { Activity, Inbox, KeyRound, LayoutGrid, ListChecks, LogOut, PanelLeft, Plus, RotateCcw, Users, ChevronsUpDown, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@shared/components/ui/dropdown-menu";
import { api } from "@shared/lib/api";
import { TEST_MODE } from "@shared/lib/env";
import type { Permission } from "@shared/lib/permissions";
import type { Panel, Staff } from "@shared/lib/types";
import { cn } from "@shared/lib/utils";
import { Avatar } from "@/components/bits";
import { AdminListsProvider, useAdminLists } from "@/lib/admin-lists";
import { ComplaintsProvider, useComplaints } from "@/lib/complaints";
import { can, PANELS, panelOf } from "@/lib/panels";
import { useSession, useStaff } from "@/lib/session";

interface Item { to: string; label: string; icon: LucideIcon; end?: boolean; count?: number }

/** The sections of the side bar. What shows depends on the role. */
function sections(staff: Staff, open?: number, people?: number): { title: string; items: Item[] }[] {
  const panel = panelOf(staff);
  const work: Item[] = [];
  if (panel === "director" && can(staff, "overview")) work.push({ to: "/director", label: "Overview", icon: LayoutGrid, end: true });
  work.push({ to: PANELS[panel].home === "/director" ? "/director/complaints" : panel === "admin" ? "/admin/complaints" : "/agency", label: "Complaints", icon: Inbox, count: open });
  const admin: Item[] = [];
  if (can(staff, "people")) admin.push({ to: "/admin/people", label: "Users", icon: Users, count: people });
  if (panel === "admin") admin.push({ to: "/admin/roles", label: "Role permissions", icon: KeyRound });
  if (can(staff, "crossings")) admin.push({ to: "/admin/crossings", label: "Crossings & agencies", icon: ListChecks });
  if (panel === "admin") admin.push({ to: "/admin/activity", label: "User activity", icon: Activity });
  return [{ title: "Workspace", items: work }, ...(admin.length ? [{ title: "Administration", items: admin }] : [])];
}

function SideBar({ shut }: { shut: boolean }) {
  const { logout, setStaff } = useSession();
  const staff = useStaff();
  const navigate = useNavigate();
  const { items } = useComplaints();
  const { people } = useAdminLists();
  const reset = async () => { if (!confirm("Put all the sample data back as it was?")) return; await api("/sample/reset", {}); setStaff({ ...staff }); window.location.assign("/"); };

  return (
    <aside className={cn("flex flex-col border-sidebar-border bg-sidebar max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-r", shut && "lg:hidden")}>
      <div className="flex min-h-[56px] items-center gap-2.5 border-b border-sidebar-border px-4">
        <Logo className="size-9" />
        <span className="leading-tight"><b className="block text-[13px]">Pakistan Land Port Authority</b><span className="block text-[12px] text-muted-foreground">Complaint management</span></span>
      </div>
      <nav aria-label="Panel" className="flex-1 overflow-y-auto px-3 py-2">
        {sections(staff, items?.filter((c) => c.open).length, people.data?.length).map((section) => (
          <div key={section.title} className="pt-2.5">
            <p className="px-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{section.title}</p>
            {section.items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => cn("flex min-h-8 items-center gap-2.5 rounded-lg px-2 text-[13px] text-zinc-600 hover:bg-sidebar-hover", isActive && "bg-sidebar-active font-medium text-foreground")}>
                <i.icon size={16} strokeWidth={1.8} className="shrink-0" /><span className="flex-1 truncate">{i.label}</span>
                {i.count !== undefined && <span className="text-[12px] text-muted-foreground">{i.count}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-2">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="w-full justify-start gap-2.5 px-2 py-1.5 text-left font-normal text-foreground">
              <Avatar name={staff.name} />
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-medium">{staff.name}</span><span className="block truncate text-[12px] text-muted-foreground">{staff.role}</span></span>
              <ChevronsUpDown size={14} aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            {TEST_MODE && staff.scope === "admin" && <DropdownMenuItem onSelect={reset}><RotateCcw />Reset sample data</DropdownMenuItem>}
            <DropdownMenuItem onSelect={async () => { await logout(); navigate("/login"); }}><LogOut />Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}

function Frame() {
  const { pathname } = useLocation();
  const staff = useStaff();
  const [shut, setShut] = useState(false);
  return (
    <div className="flex flex-1 flex-col lg:flex-row lg:items-start">
      <SideBar shut={shut} />
      <div className="flex w-full flex-1 flex-col self-stretch">
        <header className="flex min-h-[56px] flex-wrap items-center gap-3 border-b border-border bg-background px-4 md:px-8">
          <Button variant="ghost" size="icon" className="-ml-2 max-lg:hidden" onClick={() => setShut(!shut)} aria-expanded={!shut} aria-label={shut ? "Open side bar" : "Close side bar"}><PanelLeft size={16} /></Button>
          <p className="flex-1 text-[13px]"><span className="font-medium">{PANELS[panelOf(staff)].title}</span><span className="px-2 text-zinc-300">/</span><span className="text-muted-foreground">{staff.role}</span></p>
          {can(staff, "people") && pathname !== "/admin/people" && <Button asChild><Link to="/admin/people?new=1"><Plus size={15} className="mr-1.5" />New user</Link></Button>}
        </header>
        <main className="grid w-full content-start gap-5 px-4 pt-7 pb-10 md:px-8"><Outlet /></main>
      </div>
    </div>
  );
}

/** Lets in only the logins that belong to this panel, or that have this permission. The API checks again on every request. */
export function StaffLayout({ panel: only, needs }: { panel?: Panel; needs?: Permission }) {
  const { staff, loading } = useSession();
  const { pathname } = useLocation();
  if (loading) return null;
  if (!staff) return <Navigate to="/login" replace state={{ from: pathname }} />;
  const panel = panelOf(staff);
  if ((only && panel !== only) || (needs && !can(staff, needs))) return <Navigate to={PANELS[panel].home} replace />;
  return (
    <ComplaintsProvider><AdminListsProvider on={can(staff, "people") || can(staff, "crossings")}>
      <Frame />
    </AdminListsProvider></ComplaintsProvider>
  );
}
