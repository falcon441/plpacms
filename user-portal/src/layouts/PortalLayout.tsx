import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { ChevronDown, CircleUserRound, LogOut, User } from "lucide-react";
import { photos, SlimFooter } from "@shared/components/site";
import { Button } from "@shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@shared/components/ui/dropdown-menu";
import { cn } from "@shared/lib/utils";
import { useSession } from "@/lib/session";

const item = "flex min-h-[50px] items-center border-y-[3px] border-transparent px-px";

export function PortalLayout() {
  const { user, logout } = useSession();
  const navigate = useNavigate();
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <header className="border-b border-border bg-background">
        <div className="shell max-w-[1400px] lg:w-[88%] flex min-h-[58px] flex-wrap items-stretch justify-between gap-x-9 pt-1.5 md:pt-0">
          <b className="self-center py-2 text-[18px]">My complaints</b>
          <nav aria-label="My account" className="order-3 flex flex-[1_0_100%] flex-wrap gap-x-[22px] md:order-none md:flex-1 md:gap-x-[26px]">
            {[["/", "Overview"], ["/complaints", "Complaints"]].map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => cn(item, isActive && "border-b-current font-semibold")}>{label}</NavLink>
            ))}
          </nav>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2 self-center px-2 text-sm font-normal text-foreground">
                <CircleUserRound className="size-7" aria-hidden />
                {user?.firstName} {user?.lastName}
                <ChevronDown className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem asChild className="min-h-10 cursor-pointer"><Link to="/profile"><User aria-hidden />Profile</Link></DropdownMenuItem>
              <DropdownMenuItem className="min-h-10 cursor-pointer" onSelect={async () => { await logout(); navigate("/login"); }}><LogOut aria-hidden />Log out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <img {...photos.queue} className="h-[140px] w-full object-cover object-[50%_60%] md:h-[190px]" />
      <main className="shell max-w-[1400px] lg:w-[88%] relative -mt-16 grid content-start gap-4 pt-6 pb-8"><Outlet /></main>
      <SlimFooter wide />
    </div>
  );
}
