import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { NotFound } from "@shared/components/ErrorPage";
import { AgencyComplaintPage } from "@/agency/AgencyComplaintPage";
import { AgencyListPage } from "@/agency/AgencyListPage";
import { ComplaintList } from "@/components/complaints";
import { LoginPage } from "@/components/LoginPage";
import { SetPasswordPage } from "@/components/SetPasswordPage";
import { DirectorComplaintPage } from "@/director/DirectorComplaintPage";
import { DirectorOverviewPage } from "@/director/DirectorOverviewPage";
import { StaffLayout } from "@/layouts/StaffLayout";
import { can } from "@/lib/panels";
import { SessionProvider, useStaff } from "@/lib/session";
import { ActivityPage } from "@/super-admin/ActivityPage";
import { AdminComplaintPage } from "@/super-admin/AdminComplaintPage";
import { CrossingsPage } from "@/super-admin/CrossingsPage";
import { PeoplePage } from "@/super-admin/PeoplePage";
import { RolesPage } from "@/super-admin/RolesPage";

function DirectorHome() {
  return can(useStaff(), "overview") ? <DirectorOverviewPage /> : <Navigate to="/director/complaints" replace />;
}

export function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <SessionProvider>
      <div className="flex min-h-screen flex-col">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/set-password" element={<SetPasswordPage />} />

          <Route path="/agency" element={<StaffLayout panel="agency" />}>
            <Route index element={<AgencyListPage />} />
            <Route path="complaints/:id" element={<AgencyComplaintPage />} />
          </Route>

          <Route path="/director" element={<StaffLayout panel="director" />}>
            <Route index element={<DirectorHome />} />
            <Route path="complaints" element={<ComplaintList base="/director" sub={() => "Late ones are first."} sort={(a, b) => Number(b.late) - Number(a.late)} />} />
            <Route path="complaints/:id" element={<DirectorComplaintPage />} />
          </Route>

          <Route path="/admin" element={<StaffLayout panel="admin" />}>
            <Route index element={<Navigate to="/admin/complaints" replace />} />
            <Route path="complaints" element={<ComplaintList base="/admin" sub={(n, all) => `${n} of ${all} shown`} />} />
            <Route path="complaints/:id" element={<AdminComplaintPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="activity" element={<ActivityPage />} />
          </Route>
          {/* Open to any role the super admin has ticked, not only to the super admin. */}
          <Route element={<StaffLayout needs="people" />}>
            <Route path="/admin/people" element={<PeoplePage />} />
          </Route>
          <Route element={<StaffLayout needs="crossings" />}>
            <Route path="/admin/crossings" element={<CrossingsPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </SessionProvider>
  );
}
