import { useEffect, useMemo, useState } from "react";
import { parseApiError } from "../../api/axios.js";
import { getRegistrationForm, saveRegistrationForm } from "../../api/registrationService.js";
import { fieldsFromServer, fieldsToPayload, validateFields } from "../../registration/config.js";
import Alert from "../Alert.jsx";
import FormBuilder from "./FormBuilder.jsx";
import FormPreview from "./FormPreview.jsx";

export default function RegistrationFormPanel({ eventId, onDirtyChange }) {
  const [fields, setFields] = useState(null);
  const [snapshot, setSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const dirty = fields !== null && JSON.stringify(fields) !== snapshot;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    getRegistrationForm(eventId)
      .then((data) => {
        if (!active) return;
        const loaded = fieldsFromServer(data.config);
        setFields(loaded);
        setSnapshot(JSON.stringify(loaded));
      })
      .catch((err) => {
        if (active) setLoadError(parseApiError(err).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  useEffect(() => {
    if (onDirtyChange) onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const previewFields = useMemo(
    () => (fields ? fieldsToPayload(fields).fields : []),
    [fields]
  );

  const handleSave = async () => {
    setSaveError("");
    setSaveMessage("");

    const problem = validateFields(fields);
    if (problem) {
      setSaveError(problem);
      return;
    }

    setSaving(true);
    try {
      const data = await saveRegistrationForm(eventId, fieldsToPayload(fields));
      const saved = fieldsFromServer(data.config);
      setFields(saved);
      setSnapshot(JSON.stringify(saved));
      setSaveMessage("Registration form saved.");
    } catch (err) {
      const parsed = parseApiError(err);
      const first = Object.entries(parsed.fieldErrors)[0];
      setSaveError(first ? `${first[0]}: ${first[1]}` : parsed.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (loadError || fields === null) {
    return <Alert>{loadError || "Could not load the registration form."}</Alert>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Registration form</h2>
          <p className="text-sm text-slate-600">
            Design the extra questions attendees answer when they register.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs font-medium ${dirty ? "text-amber-600" : "text-slate-500"}`}>
            {dirty ? "Unsaved changes" : "All changes saved"}
          </span>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save form"}
          </button>
        </div>
      </div>

      {saveError && <Alert>{saveError}</Alert>}
      {saveMessage && !dirty && <Alert type="success">{saveMessage}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <FormBuilder fields={fields} onChange={setFields} />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">What attendees will see</h3>
          <FormPreview fields={previewFields} />
        </div>
      </div>
    </div>
  );
}