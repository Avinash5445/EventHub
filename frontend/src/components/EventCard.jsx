import { Link } from "react-router-dom";
import { assetUrl } from "../api/axios.js";
import { formatDateTime } from "../utils/format.js";
import StatusBadge from "./StatusBadge.jsx";

export default function EventCard({ event }) {
  const banner = assetUrl(event.bannerUrl);
  const logo = assetUrl(event.logoUrl);

  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="relative h-36 w-full bg-gradient-to-br from-indigo-500 to-purple-600">
        {banner && (
          <img src={banner} alt="" className="h-full w-full object-cover" />
        )}
        <div className="absolute right-3 top-3">
          <StatusBadge status={event.status} />
        </div>
      </div>

      <div className="px-5 pb-5">
        {logo ? (
          <img
            src={logo}
            alt=""
            className="relative -mt-7 mb-2 h-14 w-14 rounded-xl border-2 border-white bg-white object-cover shadow"
          />
        ) : (
          <div className="h-3" />
        )}

        <h3 className="truncate text-lg font-semibold text-slate-900">{event.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{event.description}</p>

        <dl className="mt-4 space-y-1 text-sm text-slate-600">
          <div className="flex gap-2">
            <dt className="font-medium text-slate-500">Starts</dt>
            <dd>{formatDateTime(event.startDateTime)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-slate-500">Ends</dt>
            <dd>{formatDateTime(event.endDateTime)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-slate-500">Venue</dt>
            <dd className="truncate">{event.venue}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            to={`/events/${event.id}`}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Manage
          </Link>
          <Link
            to={`/events/${event.id}/page`}
            className="rounded-lg border border-indigo-300 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Customize page
          </Link>
          <Link
            to={`/events/${event.id}/registration`}
            className="rounded-lg border border-indigo-300 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Registration setup
          </Link>
          {event.status !== "DRAFT" && (
            <a
              href={`/event/${event.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View public page
            </a>
          )}
        </div>
      </div>
    </article>
  );
}