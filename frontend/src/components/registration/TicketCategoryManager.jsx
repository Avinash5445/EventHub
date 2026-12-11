import { useCallback, useEffect, useState } from "react";
import { parseApiError } from "../../api/axios.js";
import {
  createTicketCategory,
  deleteTicketCategory,
  getTicketCategories,
  updateTicketCategory,
} from "../../api/registrationService.js";
import { formatDateTime } from "../../utils/format.js";
import Alert from "../Alert.jsx";
import FormInput from "../FormInput.jsx";

const MAX_CATEGORIES = 10;

const pad = (value) => String(value).padStart(2, "0");

const toLocalInput = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;

const sliceLocal = (value) => (value ? value.slice(0, 16) : "");

const STATUS_STYLES = {
  OPEN: { label: "Open", className: "bg-green-100 text-green-700 ring-green-300" },
  UPCOMING: { label: "Opens soon", className: "bg-amber-100 text-amber-700 ring-amber-300" },
  CLOSED: { label: "Closed", className: "bg-slate-100 text-slate-700 ring-slate-300" },
  SOLD_OUT: { label: "Sold out", className: "bg-red-100 text-red-700 ring-red-300" },
};

function AvailabilityBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.CLOSED;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.className}`}
    >
      {style.label}
    </span>
  );
}

function TicketCategoryForm({ eventId, event, initial, onCancel, onSaved }) {
  const isEdit = Boolean(initial);

  const [form, setForm] = useState(() =>
    initial
      ? {
          name: initial.name,
          description: initial.description ?? "",
          capacity: String(initial.capacity),
          registrationStart: sliceLocal(initial.registrationStart),
          registrationEnd: sliceLocal(initial.registrationEnd),
        }
      : {
          name: "",
          description: "",
          capacity: "",
          registrationStart: toLocalInput(new Date()),
          registrationEnd: sliceLocal(event.endDateTime),
        }
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Name is required";

    const capacity = Number(form.capacity);
    if (!form.capacity || !Number.isInteger(capacity) || capacity < 1) {
      next.capacity = "Capacity must be a whole number of at least 1";
    } else if (capacity > 1000000) {
      next.capacity = "Capacity must be at most 1,000,000";
    } else if (isEdit && capacity < initial.registeredCount) {
      next.capacity = `Capacity cannot be lower than the ${initial.registeredCount} seats already booked`;
    }

    if (!form.registrationStart) next.registrationStart = "Registration start is required";
    if (!form.registrationEnd) next.registrationEnd = "Registration end is required";

    if (form.registrationStart && form.registrationEnd) {
      const start = new Date(form.registrationStart);
      const end = new Date(form.registrationEnd);
      if (end <= start) {
        next.registrationEnd = "Registration end must be after the start";
      } else if (event.endDateTime && end > new Date(event.endDateTime)) {
        next.registrationEnd = "Registration must close before the event ends";
      }
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      capacity: Number(form.capacity),
      registrationStart: form.registrationStart,
      registrationEnd: form.registrationEnd,
    };

    setSubmitting(true);
    try {
      const saved = isEdit
        ? await updateTicketCategory(eventId, initial.id, payload)
        : await createTicketCategory(eventId, payload);
      onSaved(saved, isEdit);
    } catch (err) {
      const parsed = parseApiError(err);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-indigo-200"
    >
      <h3 className="text-base font-semibold">
        {isEdit ? `Edit "${initial.name}"` : "New ticket category"}
      </h3>

      <Alert>{serverError}</Alert>

      <FormInput
        label="Name"
        name="name"
        value={form.name}
        onChange={handleChange}
        error={errors.name}
        placeholder="General admission"
        maxLength={100}
        required
      />

      <FormInput
        label="Description"
        name="description"
        multiline
        rows={2}
        value={form.description}
        onChange={handleChange}
        error={errors.description}
        placeholder="What does this ticket include? (optional)"
        maxLength={500}
      />

      <FormInput
        label="Capacity (number of seats)"
        name="capacity"
        type="number"
        value={form.capacity}
        onChange={handleChange}
        error={errors.capacity}
        placeholder="100"
        required
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormInput
          label="Registration opens"
          name="registrationStart"
          type="datetime-local"
          value={form.registrationStart}
          onChange={handleChange}
          error={errors.registrationStart}
          required
        />
        <FormInput
          label="Registration closes"
          name="registrationEnd"
          type="datetime-local"
          value={form.registrationEnd}
          onChange={handleChange}
          error={errors.registrationEnd}
          required
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Saving..." : isEdit ? "Save changes" : "Add category"}
        </button>
      </div>
    </form>
  );
}

export default function TicketCategoryManager({ event }) {
  const eventId = event.id;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | category

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCategories(await getTicketCategories(eventId));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = (saved, wasEdit) => {
    setCategories((prev) =>
      wasEdit ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved]
    );
    setEditing(null);
    setFlash(wasEdit ? "Ticket category updated." : "Ticket category added.");
  };

  const handleDelete = async (category) => {
    if (!window.confirm(`Delete the "${category.name}" ticket category?`)) return;
    setFlash("");
    setError("");
    try {
      await deleteTicketCategory(eventId, category.id);
      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setFlash("Ticket category deleted.");
    } catch (err) {
      setError(parseApiError(err).message);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Ticket categories</h2>
          <p className="text-sm text-slate-600">
            Each category has its own seat capacity and registration window.
          </p>
        </div>
        {editing === null && (
          <button
            type="button"
            disabled={categories.length >= MAX_CATEGORIES}
            onClick={() => {
              setFlash("");
              setEditing("new");
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add category
          </button>
        )}
      </div>

      {flash && <Alert type="success">{flash}</Alert>}
      {error && <Alert>{error}</Alert>}

      {editing !== null && (
        <TicketCategoryForm
          eventId={eventId}
          event={event}
          initial={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}

      {categories.length === 0 && editing === null ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-slate-800">No ticket categories yet</p>
          <p className="mt-1 text-sm text-slate-600">
            Add at least one category so attendees can register.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {categories.map((category) => {
            const percent = Math.min(
              100,
              Math.round((category.registeredCount / category.capacity) * 100)
            );
            return (
              <article
                key={category.id}
                className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 truncate text-base font-semibold">{category.name}</h3>
                  <AvailabilityBadge status={category.status} />
                </div>

                {category.description && (
                  <p className="mt-1 text-sm text-slate-600">{category.description}</p>
                )}

                <div className="mt-4">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>
                      {category.registeredCount} / {category.capacity} booked
                    </span>
                    <span>{category.seatsLeft} left</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
                  </div>
                </div>

                <dl className="mt-4 space-y-1 text-sm text-slate-600">
                  <div className="flex gap-2">
                    <dt className="font-medium text-slate-500">Opens</dt>
                    <dd>{formatDateTime(category.registrationStart)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-slate-500">Closes</dt>
                    <dd>{formatDateTime(category.registrationEnd)}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFlash("");
                      setEditing(category);
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(category)}
                    className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}