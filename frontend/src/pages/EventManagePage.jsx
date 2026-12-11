import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { parseApiError } from "../api/axios.js";
import { getEvent, getParticipants } from "../api/eventService.js";
import Alert from "../components/Alert.jsx";
import EventStatusControls from "../components/manage/EventStatusControls.jsx";
import ParticipantsPanel from "../components/manage/ParticipantsPanel.jsx";
import StatCard from "../components/StatCard.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatDateTime } from "../utils/format.js";

export default function EventManagePage() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(
    async (isRefresh) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");
      try {
        const [eventData, participantData] = await Promise.all([
          getEvent(eventId),
          getParticipants(eventId),
        ]);
        setEvent(eventData);
        setData(participantData);
      } catch (err) {
        setError(parseApiError(err).message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const totals = useMemo(() => {
    if (!data) return { capacity: 0, booked: 0 };
    return data.ticketCategories.reduce(
      (sum, ticket) => ({
        capacity: sum.capacity + ticket.capacity,
        booked: sum.booked + ticket.registeredCount,
      }),
      { capacity: 0, booked: 0 }
    );
  }, [data]);

  const publicUrl = event ? `${window.location.origin}/event/${event.slug}` : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setCopied(false);
    }
  };

  const handleDeleted = () => {
    navigate("/dashboard", {
      replace: true,
      state: { flash: `Event "${event.title}" was deleted.` },
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (!event || !data) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Alert>{error || "Could not load this event."}</Alert>
        <Link to="/dashboard" className="text-sm font-medium text-indigo-600 hover:underline">
          &larr; Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link to="/dashboard" className="text-sm font-medium text-indigo-600 hover:underline">
          &larr; Back to dashboard
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="truncate text-2xl font-bold">{event.title}</h1>
              <StatusBadge status={event.status} />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {formatDateTime(event.startDateTime)} &ndash; {formatDateTime(event.endDateTime)} &middot;{" "}
              {event.venue}
            </p>
          </div>
          <EventStatusControls
            event={event}
            registrationCount={data.total}
            onStatusChanged={setEvent}
            onDeleted={handleDeleted}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={`/events/${event.id}/page`}
            className="rounded-lg border border-indigo-300 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Customize page
          </Link>
          <Link
            to={`/events/${event.id}/registration`}
            className="rounded-lg border border-indigo-300 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Registration setup
          </Link>
          {event.status !== "DRAFT" && (
            <>
              <a
                href={`/event/${event.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                View public page
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copied ? "Link copied!" : "Copy public link"}
              </button>
            </>
          )}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Registrations" value={data.total} tone="indigo" />
        <StatCard label="Seats booked" value={`${totals.booked} / ${totals.capacity}`} tone="green" />
        <StatCard label="Seats left" value={Math.max(0, totals.capacity - totals.booked)} tone="amber" />
        <StatCard label="Ticket categories" value={data.ticketCategories.length} tone="slate" />
      </section>

      {data.ticketCategories.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Ticket sales</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.ticketCategories.map((ticket) => {
              const percent = Math.min(100, Math.round((ticket.registeredCount / ticket.capacity) * 100));
              return (
                <div key={ticket.id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate font-semibold">{ticket.name}</span>
                    <span className="shrink-0 text-slate-600">
                      {ticket.registeredCount} / {ticket.capacity}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <ParticipantsPanel
        event={event}
        data={data}
        refreshing={refreshing}
        onRefresh={() => load(true)}
      />
    </div>
  );
}