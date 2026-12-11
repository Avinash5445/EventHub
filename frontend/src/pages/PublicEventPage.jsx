import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { parseApiError } from "../api/axios.js";
import { getPublicEvent } from "../api/publicService.js";
import LandingPageView from "../components/landing/LandingPageView.jsx";
import PublicRegistrationForm from "../components/public/PublicRegistrationForm.jsx";
import RegistrationConfirmation from "../components/public/RegistrationConfirmation.jsx";
import { normalizeConfig } from "../landing/config.js";

const scrollToRegistration = () => {
  const target = document.getElementById("register");
  if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
};

export default function PublicEventPage() {
  const { slug } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [formVersion, setFormVersion] = useState(0);

  const load = useCallback(
    async (silent) => {
      if (!silent) {
        setLoading(true);
        setError("");
        setNotFound(false);
      }
      try {
        setData(await getPublicEvent(slug));
      } catch (err) {
        if (silent) return;
        if (err.response && err.response.status === 404) setNotFound(true);
        else setError(parseApiError(err).message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const eventTitle = data ? data.event.title : "";
  useEffect(() => {
    if (!eventTitle) return undefined;
    document.title = eventTitle;
    return () => {
      document.title = "EventHub";
    };
  }, [eventTitle]);

  const config = useMemo(() => (data ? normalizeConfig(data.landingPage) : null), [data]);

  const handleRegistered = (result) => {
    setConfirmation(result);
    load(true); // refresh remaining seats in the background
    setTimeout(scrollToRegistration, 50);
  };

  const handleRegisterAnother = () => {
    setConfirmation(null);
    setFormVersion((version) => version + 1); // resets the form to a clean state
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (notFound || error || !data || !config) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-3xl font-bold text-slate-900">
          {notFound ? "Event not found" : "Something went wrong"}
        </h1>
        <p className="mt-2 max-w-md text-slate-600">
          {notFound
            ? "This event does not exist or is not published yet."
            : error || "We could not load this event. Please try again."}
        </p>
        {!notFound && (
          <button
            type="button"
            onClick={() => load(false)}
            className="mt-6 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Try again
          </button>
        )}
        <Link to="/" className="mt-4 text-sm font-medium text-indigo-600 hover:underline">
          Go to EventHub
        </Link>
      </div>
    );
  }

  let slot;
  if (confirmation) {
    slot = (
      <RegistrationConfirmation confirmation={confirmation} onRegisterAnother={handleRegisterAnother} />
    );
  } else if (!data.registrationOpen) {
    slot = (
      <div className="rounded-2xl bg-white p-8 text-center text-slate-900 shadow-lg ring-1 ring-slate-200">
        <h2 className="text-xl font-bold">Registration is closed</h2>
        <p className="mt-2 text-sm text-slate-600">
          This event is no longer accepting registrations.
        </p>
      </div>
    );
  } else {
    slot = (
      <PublicRegistrationForm
        key={formVersion}
        slug={slug}
        ticketCategories={data.ticketCategories}
        formFields={data.formFields}
        onRegistered={handleRegistered}
        onRefresh={() => load(true)}
      />
    );
  }

  return (
    <LandingPageView
      event={data.event}
      config={config}
      mode="public"
      onRegisterClick={scrollToRegistration}
      registrationSlot={slot}
    />
  );
}