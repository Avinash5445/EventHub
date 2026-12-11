import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { parseApiError } from "../api/axios.js";
import { getEvent } from "../api/eventService.js";
import Alert from "../components/Alert.jsx";
import RegistrationFormPanel from "../components/registration/RegistrationFormPanel.jsx";
import TicketCategoryManager from "../components/registration/TicketCategoryManager.jsx";

const TABS = [
  { id: "tickets", label: "Ticket categories" },
  { id: "form", label: "Registration form" },
];

export default function RegistrationSetupPage() {
  const { eventId } = useParams();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("tickets");
  const [formDirty, setFormDirty] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getEvent(eventId)
      .then((data) => {
        if (active) setEvent(data);
      })
      .catch((err) => {
        if (active) setError(parseApiError(err).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleBackClick = (clickEvent) => {
    if (formDirty && !window.confirm("You have unsaved form changes. Leave without saving?")) {
      clickEvent.preventDefault();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (error || !event) {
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
    <div className="space-y-6">
      <div>
        <Link
          to="/dashboard"
          onClick={handleBackClick}
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          &larr; Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Registration setup</h1>
        <p className="mt-1 text-sm text-slate-600">{event.title}</p>
      </div>

      <div className="flex w-full max-w-md rounded-lg bg-slate-100 p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              tab === item.id ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Both panels stay mounted so unsaved form edits survive a tab switch. */}
      <div className={tab === "tickets" ? "block" : "hidden"}>
        <TicketCategoryManager event={event} />
      </div>
      <div className={tab === "form" ? "block" : "hidden"}>
        <RegistrationFormPanel eventId={eventId} onDirtyChange={setFormDirty} />
      </div>
    </div>
  );
}