import { useNavigate } from "react-router-dom";
import { assetUrl } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function DashboardPage() {
  const { organization, logout } = useAuth();
  const navigate = useNavigate();

  const logoSrc = assetUrl(organization.logoUrl);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <span className="text-xl font-bold text-indigo-600">EventHub</span>
          <div className="flex items-center gap-3">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={`${organization.name} logo`}
                className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                {organization.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="hidden text-sm font-medium text-slate-700 sm:inline">
              {organization.name}
            </span>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="rounded-2xl bg-white p-8 shadow ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold">Welcome, {organization.name}</h1>
          <p className="mt-2 text-slate-600">
            You are signed in as <span className="font-medium">{organization.email}</span>.
          </p>
          {organization.phone && (
            <p className="mt-1 text-sm text-slate-600">
              Phone: <span className="font-medium">{organization.phone}</span>
            </p>
          )}
          {organization.description && (
            <p className="mt-4 whitespace-pre-line text-sm text-slate-700">
              {organization.description}
            </p>
          )}
          <p className="mt-6 text-xs text-slate-400">
            Organization ID #{organization.id} (resolved server-side from your JWT)
          </p>
        </div>
      </main>
    </div>
  );
}