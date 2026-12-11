import { Fragment, useMemo, useState } from "react";
import { csvFilename, downloadCsv, toCsv } from "../../utils/csv.js";
import { formatCsvDateTime, toLocalDateKey } from "../../utils/dates.js";
import { formatDateTime } from "../../utils/format.js";

const PAGE_SIZES = [10, 25, 50];

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

const formatAnswer = (value) => {
  if (Array.isArray(value)) return value.join(", ");
  if (value === undefined || value === null) return "";
  return String(value);
};

export default function ParticipantsPanel({ event, data, onRefresh, refreshing }) {
  const [search, setSearch] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [expandedId, setExpandedId] = useState(null);

  const { participants, formFields, ticketCategories } = data;
  const filtersActive = Boolean(search || ticketId || from || to);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return participants.filter((participant) => {
      if (ticketId && String(participant.ticketCategoryId) !== ticketId) return false;
      if (
        term &&
        !(
          participant.fullName.toLowerCase().includes(term) ||
          participant.email.toLowerCase().includes(term) ||
          participant.registrationCode.toLowerCase().includes(term)
        )
      ) {
        return false;
      }
      if (from || to) {
        const key = toLocalDateKey(participant.registeredAt);
        if (from && key < from) return false;
        if (to && key > to) return false;
      }
      return true;
    });
  }, [participants, search, ticketId, from, to]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setTicketId("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const handleExport = () => {
    const columns = [
      { header: "Registration ID", value: (p) => p.registrationCode },
      { header: "Full name", value: (p) => p.fullName },
      { header: "Email", value: (p) => p.email },
      { header: "Ticket", value: (p) => p.ticketCategoryName },
      { header: "Registered at", value: (p) => formatCsvDateTime(p.registeredAt) },
      { header: "Confirmation email sent", value: (p) => (p.confirmationEmailSent ? "Yes" : "No") },
      ...formFields.map((field) => ({
        header: field.label,
        value: (p) => formatAnswer(p.answers ? p.answers[field.id] : ""),
      })),
    ];
    downloadCsv(csvFilename(event.title), toCsv(columns, filtered));
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Participants</h2>
          <p className="text-sm text-slate-600">
            {filtersActive
              ? `Showing ${filtered.length} of ${participants.length} registrations`
              : `${participants.length} registration${participants.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      {data.truncated && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This event has {data.total} registrations. Only the newest {participants.length} are loaded here.
        </p>
      )}

      <div className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 md:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          value={search}
          onChange={(e) => changeFilter(setSearch)(e.target.value)}
          placeholder="Search name, email or ID"
          className={`${inputClass} lg:col-span-2`}
        />
        <select
          value={ticketId}
          onChange={(e) => changeFilter(setTicketId)(e.target.value)}
          className={inputClass}
        >
          <option value="">All tickets</option>
          {ticketCategories.map((ticket) => (
            <option key={ticket.id} value={String(ticket.id)}>
              {ticket.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          From
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => changeFilter(setFrom)(e.target.value)}
            className={`${inputClass} w-full`}
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          To
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => changeFilter(setTo)(e.target.value)}
            className={`${inputClass} w-full`}
          />
        </label>
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-left text-sm font-medium text-indigo-600 hover:underline md:col-span-2 lg:col-span-5"
          >
            Clear filters
          </button>
        )}
      </div>

      {participants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-slate-800">No registrations yet</p>
          <p className="mt-1 text-sm text-slate-600">
            Publish the event and share its public page to start receiving registrations.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-12 text-center text-sm text-slate-600 ring-1 ring-slate-200">
          No registrations match your filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Registration ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Answers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((participant) => {
                  const expanded = expandedId === participant.id;
                  return (
                    <Fragment key={participant.id}>
                      <tr className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                          {participant.registrationCode}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">{participant.fullName}</td>
                        <td className="px-4 py-3 text-slate-600">{participant.email}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {participant.ticketCategoryName}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTime(participant.registeredAt)}
                        </td>
                        <td className="px-4 py-3">
                          {formFields.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => setExpandedId(expanded ? null : participant.id)}
                              className="text-xs font-semibold text-indigo-600 hover:underline"
                            >
                              {expanded ? "Hide" : "View"}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">&mdash;</span>
                          )}
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-slate-50">
                          <td colSpan={6} className="px-4 py-3">
                            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                              {formFields.map((field) => {
                                const answer = formatAnswer(participant.answers?.[field.id]);
                                return (
                                  <div key={field.id}>
                                    <dt className="text-xs font-medium text-slate-500">{field.label}</dt>
                                    <dd className="text-sm text-slate-900">
                                      {answer || <span className="text-slate-400">&mdash;</span>}
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
            <label className="flex items-center gap-2">
              Rows per page
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-3">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
                className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
                className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}