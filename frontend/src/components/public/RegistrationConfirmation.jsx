import { useState } from "react";
import { formatDateTime } from "../../utils/format.js";

export default function RegistrationConfirmation({ confirmation, onRegisterAnother }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(confirmation.registrationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white p-8 text-center text-slate-900 shadow-lg ring-1 ring-slate-200">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
        <svg
          viewBox="0 0 24 24"
          className="h-8 w-8 text-green-600"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h2 className="mt-4 text-2xl font-bold">You&apos;re registered!</h2>
      <p className="mt-1 text-sm text-slate-600">
        Thanks, {confirmation.fullName}. Your spot for{" "}
        <span className="font-semibold">{confirmation.eventTitle}</span> is confirmed.
      </p>

      <div className="mx-auto mt-6 max-w-sm rounded-xl bg-indigo-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-700">Registration ID</p>
        <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-indigo-900">
          {confirmation.registrationCode}
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="mt-2 text-xs font-semibold text-indigo-700 hover:underline"
        >
          {copied ? "Copied!" : "Copy ID"}
        </button>
      </div>

      <dl className="mx-auto mt-6 max-w-sm space-y-2 text-left text-sm">
        <div className="flex gap-3">
          <dt className="w-16 shrink-0 font-medium text-slate-500">Ticket</dt>
          <dd>{confirmation.ticketCategoryName}</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-16 shrink-0 font-medium text-slate-500">When</dt>
          <dd>
            {formatDateTime(confirmation.startDateTime)} &ndash; {formatDateTime(confirmation.endDateTime)}
          </dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-16 shrink-0 font-medium text-slate-500">Where</dt>
          <dd>{confirmation.venue}</dd>
        </div>
      </dl>

      <p className="mt-6 text-sm text-slate-600">
        A confirmation email is on its way to{" "}
        <span className="font-semibold">{confirmation.email}</span>. Keep your Registration ID handy for
        check-in.
      </p>

      <button
        type="button"
        onClick={onRegisterAnother}
        className="mt-6 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Register another person
      </button>
    </div>
  );
}