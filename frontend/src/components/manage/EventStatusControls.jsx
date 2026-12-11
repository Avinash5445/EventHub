import { useState } from "react";
import { parseApiError } from "../../api/axios.js";
import { deleteEvent, updateEventStatus } from "../../api/eventService.js";
import Alert from "../Alert.jsx";

const ACTIONS = {
  DRAFT: [
    {
      label: "Publish",
      target: "PUBLISHED",
      tone: "primary",
      confirm: "Publish this event? Its public page goes live and people can register.",
    },
  ],
  PUBLISHED: [
    {
      label: "Close registrations",
      target: "CLOSED",
      tone: "warning",
      confirm: "Close registrations? The page stays visible but nobody can register.",
    },
    {
      label: "Unpublish",
      target: "DRAFT",
      tone: "neutral",
      confirm: "Unpublish this event? The public page will show \"Event not found\" until you publish again.",
    },
  ],
  CLOSED: [
    {
      label: "Reopen registrations",
      target: "PUBLISHED",
      tone: "primary",
      confirm: "Reopen registrations for this event?",
    },
    {
      label: "Unpublish",
      target: "DRAFT",
      tone: "neutral",
      confirm: "Unpublish this event? The public page will show \"Event not found\" until you publish again.",
    },
  ],
};

const TONES = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700",
  warning: "bg-amber-500 text-white hover:bg-amber-600",
  neutral: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
};

export default function EventStatusControls({ event, registrationCount, onStatusChanged, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleStatus = async (action) => {
    if (!window.confirm(action.confirm)) return;
    setBusy(true);
    setError("");
    try {
      const updated = await updateEventStatus(event.id, action.target);
      onStatusChanged(updated);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    const typed = window.prompt(
      `Delete "${event.title}" permanently?\n\n` +
        `This also deletes ${registrationCount} registration${registrationCount === 1 ? "" : "s"}, ` +
        `all ticket categories, the landing page and uploaded images. This cannot be undone.\n\n` +
        `Type DELETE to confirm.`
    );
    if (typed !== "DELETE") return;

    setBusy(true);
    setError("");
    try {
      await deleteEvent(event.id);
      onDeleted();
    } catch (err) {
      setError(parseApiError(err).message);
      setBusy(false);
    }
  };

  const actions = ACTIONS[event.status] || [];

  return (
    <div className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action.target}
            type="button"
            disabled={busy}
            onClick={() => handleStatus(action)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold shadow-sm disabled:cursor-not-allowed disabled:opacity-60 ${TONES[action.tone]}`}
          >
            {action.label}
          </button>
        ))}
        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Delete event
        </button>
      </div>
    </div>
  );
}