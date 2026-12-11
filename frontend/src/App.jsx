import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.jsx";
import { GuestRoute, ProtectedRoute } from "./components/RouteGuards.jsx";
import CreateEventPage from "./pages/CreateEventPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import EventManagePage from "./pages/EventManagePage.jsx";
import LandingPageBuilderPage from "./pages/LandingPageBuilderPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import PublicEventPage from "./pages/PublicEventPage.jsx";
import RegistrationSetupPage from "./pages/RegistrationSetupPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Public: no login needed */}
      <Route path="/event/:slug" element={<PublicEventPage />} />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/events/new" element={<CreateEventPage />} />
          <Route path="/events/:eventId" element={<EventManagePage />} />
          <Route path="/events/:eventId/page" element={<LandingPageBuilderPage />} />
          <Route path="/events/:eventId/registration" element={<RegistrationSetupPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}