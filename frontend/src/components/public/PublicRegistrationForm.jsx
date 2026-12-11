import { useState } from "react";
import { parseApiError } from "../../api/axios.js";
import { registerForEvent } from "../../api/publicService.js";
import { validateAnswers } from "../../registration/validate.js";
import { formatDateTime } from "../../utils/format.js";
import Alert from "../Alert.jsx";
import FormInput from "../FormInput.jsx";
import DynamicFormField from "../registration/DynamicFormField.jsx";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ticketNote = (ticket) => {
  switch (ticket.status) {
    case "OPEN":
      return `${ticket.seatsLeft} ${ticket.seatsLeft === 1 ? "seat" : "seats"} left`;
    case "UPCOMING":
      return `Registration opens ${formatDateTime(ticket.registrationStart)}`;
    case "SOLD_OUT":
      return "Sold out";
    default:
      return "Registration closed";
  }
};

export default function PublicRegistrationForm({
  slug,
  ticketCategories,
  formFields,
  onRegistered,
  onRefresh,
}) {
  const firstOpen = ticketCategories.find((ticket) => ticket.status === "OPEN");

  const [ticketId, setTicketId] = useState(firstOpen ? firstOpen.id : null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [answerErrors, setAnswerErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const hasOpenTicket = ticketCategories.some((ticket) => ticket.status === "OPEN");

  const setAnswer = (id, value) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    setAnswerErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const nextErrors = {};
    if (!ticketId) nextErrors.ticketCategoryId = "Please choose a ticket";
    if (!fullName.trim()) nextErrors.fullName = "Full name is required";
    if (!email.trim()) nextErrors.email = "Email is required";
    else if (!EMAIL_REGEX.test(email.trim())) nextErrors.email = "Enter a valid email address";

    const nextAnswerErrors = validateAnswers(formFields, answers);

    if (Object.keys(nextErrors).length > 0 || Object.keys(nextAnswerErrors).length > 0) {
      setErrors(nextErrors);
      setAnswerErrors(nextAnswerErrors);
      return;
    }

    const payloadAnswers = {};
    formFields.forEach((field) => {
      const value = answers[field.id];
      if (Array.isArray(value)) {
        if (value.length > 0) payloadAnswers[field.id] = value;
      } else if (typeof value === "string" && value.trim() !== "") {
        payloadAnswers[field.id] = value.trim();
      }
    });

    setSubmitting(true);
    try {
      const confirmation = await registerForEvent(slug, {
        ticketCategoryId: ticketId,
        fullName: fullName.trim(),
        email: email.trim(),
        answers: payloadAnswers,
      });
      onRegistered(confirmation);
    } catch (err) {
      const parsed = parseApiError(err);
      const top = {};
      const fromAnswers = {};
      Object.entries(parsed.fieldErrors).forEach(([key, message]) => {
        if (key.startsWith("answers.")) fromAnswers[key.slice("answers.".length)] = message;
        else top[key] = message;
      });
      setErrors(top);
      setAnswerErrors(fromAnswers);
      setServerError(parsed.message);
      // The seat situation may have changed (e.g. sold out): refresh ticket availability.
      if (err.response && (err.response.status === 409 || err.response.status === 400)) {
        onRefresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (ticketCategories.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-slate-900 shadow-lg ring-1 ring-slate-200">
        <h2 className="text-xl font-bold">Registration</h2>
        <p className="mt-2 text-sm text-slate-600">
          Registration is not available yet. Please check back soon.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 rounded-2xl bg-white p-6 text-slate-900 shadow-lg ring-1 ring-slate-200 sm:p-8"
    >
      <div>
        <h2 className="text-2xl font-bold">Register for this event</h2>
        <p className="mt-1 text-sm text-slate-600">Choose a ticket and tell us a little about yourself.</p>
      </div>

      <Alert>{serverError}</Alert>

      <fieldset>
        <legend className="block text-sm font-medium text-slate-700">
          Ticket<span className="text-red-500"> *</span>
        </legend>
        <div className="mt-2 space-y-2">
          {ticketCategories.map((ticket) => {
            const selectable = ticket.status === "OPEN";
            const selected = ticketId === ticket.id;
            return (
              <label
                key={ticket.id}
                className={`flex items-start gap-3 rounded-xl border p-4 ${
                  selectable ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                } ${selected ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-300" : "border-slate-300"}`}
              >
                <input
                  type="radio"
                  name="ticketCategoryId"
                  value={ticket.id}
                  checked={selected}
                  disabled={!selectable}
                  onChange={() => {
                    setTicketId(ticket.id);
                    setErrors((prev) => ({ ...prev, ticketCategoryId: undefined }));
                  }}
                  className="mt-1 h-4 w-4 border-slate-300 text-indigo-600"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{ticket.name}</span>
                  {ticket.description && (
                    <span className="block text-sm text-slate-600">{ticket.description}</span>
                  )}
                  <span className="mt-1 block text-xs font-medium text-slate-500">{ticketNote(ticket)}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.ticketCategoryId && (
          <p className="mt-1 text-xs text-red-600">{errors.ticketCategoryId}</p>
        )}
        {!hasOpenTicket && (
          <p className="mt-2 text-sm text-amber-700">
            No ticket is open for registration right now.
          </p>
        )}
      </fieldset>

      <FormInput
        label="Full name"
        name="fullName"
        autoComplete="name"
        value={fullName}
        onChange={(e) => {
          setFullName(e.target.value);
          setErrors((prev) => ({ ...prev, fullName: undefined }));
        }}
        error={errors.fullName}
        maxLength={150}
        required
      />

      <FormInput
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setErrors((prev) => ({ ...prev, email: undefined }));
        }}
        error={errors.email}
        maxLength={190}
        required
      />

      {formFields.map((field) => (
        <DynamicFormField
          key={field.id}
          field={field}
          value={answers[field.id]}
          onChange={(value) => setAnswer(field.id, value)}
          error={answerErrors[field.id]}
        />
      ))}

      <button
        type="submit"
        disabled={submitting || !hasOpenTicket}
        className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-base font-semibold text-white shadow hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Registering..." : "Complete registration"}
      </button>
    </form>
  );
}