import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { parseApiError } from "../api/axios.js";
import { getDashboardStats, getEvents } from "../api/eventService.js";
import Alert from "../components/Alert.jsx";
import EventCard from "../components/EventCard.jsx";
import StatCard from "../components/StatCard.jsx";

const STATUS_FILTERS = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "CLOSED", label: "Closed" },
];

export default function DashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [flash] = useState(location.state?.flash || "");
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Clear the one-time success message from history so a refresh does not show it again.
  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsData, eventsData] = await Promise.all([getDashboardStats(), getEvents()]);
      setStats(statsData);
      setEvents(eventsData);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredEvents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return events.filter((event) => {
      const matchesStatus = statusFilter === "ALL" || event.status === statusFilter;
      const matchesSearch =
        !term ||
        event.title.toLowerCase().includes(term) ||
        event.venue.toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [events, search, statusFilter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">An overview of your events.</p>
        </div>
        <Link
          to="/events/new"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-700"
        >
          + Create event
        </Link>
      </div>

      {flash && <Alert type="success">{flash}</Alert>}

      {error && (
        <div className="space-y-3">
          <Alert>{error}</Alert>
          <button
            onClick={load}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        </div>
      ) : (
        !error && (
          <>
            {stats && (
              <section className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                <StatCard label="Total events" value={stats.totalEvents} tone="indigo" />
                <StatCard label="Upcoming" value={stats.upcomingEvents} tone="amber" />
                <StatCard label="Published" value={stats.publishedEvents} tone="green" />
                <StatCard label="Drafts" value={stats.draftEvents} tone="slate" />
                <StatCard label="Closed" value={stats.closedEvents} tone="red" />
                <StatCard label="Registrations" value={stats.totalRegistrations} tone="indigo" />
              </section>
            )}

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Your events</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by title or venue"
                    className="w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  />
                  <div className="flex rounded-lg bg-slate-100 p-1">
                    {STATUS_FILTERS.map((filter) => (
                      <button
                        key={filter.value}
                        type="button"
                        onClick={() => setStatusFilter(filter.value)}
                        className={`rounded-md px-3 py-1 text-sm font-medium ${
                          statusFilter === filter.value
                            ? "bg-white text-indigo-700 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {events.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                  <p className="text-lg font-semibold text-slate-800">No events yet</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Create your first event to get started.
                  </p>
                  <Link
                    to="/events/new"
                    className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Create event
                  </Link>
                </div>
              ) : filteredEvents.length === 0 ? (
                <div className="rounded-2xl bg-white px-6 py-12 text-center text-sm text-slate-600 ring-1 ring-slate-200">
                  No events match your search or filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredEvents.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </div>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}