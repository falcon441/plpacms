import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useSearchParams } from "react-router-dom";
import { NotFound } from "@shared/components/ErrorPage";
import { TEST_MODE } from "@shared/lib/env";
import { PortalLayout } from "@/layouts/PortalLayout";
import { saveDraft } from "@/lib/draft";
import { COMPLAINT_TYPES } from "@shared/lib/types";
import { RequireUser, useSession, SessionProvider } from "@/lib/session";
import { ComplaintDetailPage } from "@/pages/ComplaintDetailPage";
import { ComplaintFormPage } from "@/pages/ComplaintFormPage";
import { ComplaintSentPage } from "@/pages/ComplaintSentPage";
import { ComplaintsPage } from "@/pages/ComplaintsPage";
import { CodeEmailPage, ComplaintEmailPage } from "@/pages/EmailPreviewPages";
import { LoginPage } from "@/pages/LoginPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { RegisterPage } from "@/pages/RegisterPage";
import { TrackPage } from "@/pages/TrackPage";

/** Every "File a complaint" button on the website lands here. */
function Start() {
  const { user, loading } = useSession();
  const [params] = useSearchParams();
  // The website sends at most one thing here: a complaint type from the list. Anything else was typed in.
  const keys = [...params.keys()];
  if (keys.length > 1 || keys.some((k) => k !== "type" || !(COMPLAINT_TYPES as readonly string[]).includes(params.get(k)!))) return <NotFound />;
  if (loading) return null;
  saveDraft(params);
  return <Navigate to={user ? "/complaints/new" : "/register"} replace />;
}

/** Registration takes nothing in its address, so an address with extras is not a page. */
function Register() {
  return useLocation().search ? <NotFound /> : <RegisterPage />;
}

export function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <SessionProvider>
      <div className="flex min-h-screen flex-col">
        <Routes>
          <Route path="/start" element={<Start />} />
          <Route path="/track" element={<TrackPage />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireUser to="/register" />}>
            <Route path="/complaints/new" element={<ComplaintFormPage />} />
          </Route>
          <Route element={<RequireUser to="/login" />}>
            <Route path="/complaints/:id/sent" element={<ComplaintSentPage />} />
            <Route element={<PortalLayout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/complaints" element={<ComplaintsPage />} />
              <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>
          {TEST_MODE && <Route path="/preview/code-email" element={<CodeEmailPage />} />}
          {TEST_MODE && <Route path="/preview/complaint-email" element={<ComplaintEmailPage />} />}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </SessionProvider>
  );
}
