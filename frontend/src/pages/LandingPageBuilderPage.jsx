import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { parseApiError } from "../api/axios.js";
import { getLandingPage, saveLandingPage, uploadLandingImage } from "../api/landingPageService.js";
import Alert from "../components/Alert.jsx";
import LandingPageView from "../components/landing/LandingPageView.jsx";
import SectionEditor, { TextInput } from "../components/landing/SectionEditors.jsx";
import ThemeEditor from "../components/landing/ThemeEditor.jsx";
import { SECTION_ORDER, SECTION_TYPES, createSection, normalizeConfig } from "../landing/config.js";

const TABS = [
  { id: "design", label: "Design" },
  { id: "sections", label: "Sections" },
];

const arrowButton =
  "flex h-5 w-6 items-center justify-center rounded text-[10px] text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30";

export default function LandingPageBuilderPage() {
  const { eventId } = useParams();

  const [event, setEvent] = useState(null);
  const [config, setConfig] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [tab, setTab] = useState("design");
  const [expandedId, setExpandedId] = useState(null);
  const [mobileView, setMobileView] = useState("edit");

  const dirty = config !== null && JSON.stringify(config) !== savedSnapshot;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    getLandingPage(eventId)
      .then((data) => {
        if (!active) return;
        const normalized = normalizeConfig(data.config);
        setEvent(data.event);
        setConfig(normalized);
        setSavedSnapshot(JSON.stringify(normalized));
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

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const updateSection = (sectionId, patch) =>
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((section) =>
        section.id === sectionId ? { ...section, ...patch } : section
      ),
    }));

  const moveSection = (index, direction) =>
    setConfig((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.sections.length) return prev;
      const next = [...prev.sections];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, sections: next };
    });

  const removeSection = (sectionId) => {
    if (!window.confirm("Remove this section and all of its content?")) return;
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((section) => section.id !== sectionId),
    }));
    setExpandedId((current) => (current === sectionId ? null : current));
  };

  const addSection = (type) => {
    const section = createSection(type);
    setConfig((prev) => ({ ...prev, sections: [...prev.sections, section] }));
    setExpandedId(section.id);
  };

  const handleUpload = async (file) => {
    const result = await uploadLandingImage(eventId, file);
    return result.url;
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    setSaveMessage("");
    try {
      const data = await saveLandingPage(eventId, config);
      const normalized = normalizeConfig(data.config);
      setEvent(data.event);
      setConfig(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
      setSaveMessage("Landing page saved.");
    } catch (err) {
      const parsed = parseApiError(err);
      const first = Object.entries(parsed.fieldErrors)[0];
      setSaveError(first ? `${first[0]}: ${first[1]}` : parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBackClick = (clickEvent) => {
    if (dirty && !window.confirm("You have unsaved changes. Leave without saving?")) {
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

  if (loadError || !config || !event) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Alert>{loadError || "Could not load this landing page."}</Alert>
        <Link to="/dashboard" className="text-sm font-medium text-indigo-600 hover:underline">
          &larr; Back to dashboard
        </Link>
      </div>
    );
  }

  const usedTypes = new Set(config.sections.map((section) => section.type));
  const availableTypes = SECTION_ORDER.filter((type) => !usedTypes.has(type));

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Link
              to="/dashboard"
              onClick={handleBackClick}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              &larr; Back to dashboard
            </Link>
            <h1 className="truncate text-lg font-bold">Landing page: {event.title}</h1>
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
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>

      {saveError && <Alert>{saveError}</Alert>}
      {saveMessage && !dirty && <Alert type="success">{saveMessage}</Alert>}

      <div className="flex rounded-lg bg-slate-100 p-1 lg:hidden">
        {[
          { id: "edit", label: "Edit" },
          { id: "preview", label: "Preview" },
        ].map((view) => (
          <button
            key={view.id}
            type="button"
            onClick={() => setMobileView(view.id)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              mobileView === view.id ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600"
            }`}
          >
            {view.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <aside className={`${mobileView === "edit" ? "block" : "hidden"} space-y-4 lg:block`}>
          <div className="flex rounded-lg bg-slate-100 p-1">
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

          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            {tab === "design" ? (
              <ThemeEditor config={config} onChange={setConfig} />
            ) : (
              <div className="space-y-4">
                {config.sections.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500">
                    No sections yet. Add one below.
                  </p>
                )}

                {config.sections.map((section, index) => {
                  const meta = SECTION_TYPES[section.type];
                  const expanded = expandedId === section.id;
                  return (
                    <div key={section.id} className="rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 px-3 py-2">
                        <div className="flex flex-col">
                          <button
                            type="button"
                            aria-label="Move section up"
                            disabled={index === 0}
                            onClick={() => moveSection(index, -1)}
                            className={arrowButton}
                          >
                            &#9650;
                          </button>
                          <button
                            type="button"
                            aria-label="Move section down"
                            disabled={index === config.sections.length - 1}
                            onClick={() => moveSection(index, 1)}
                            className={arrowButton}
                          >
                            &#9660;
                          </button>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{section.title || meta.label}</p>
                          <p className="text-xs text-slate-500">
                            {meta.label}
                            {!section.enabled && " \u00b7 Hidden"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : section.id)}
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {expanded ? "Close" : "Edit"}
                        </button>
                      </div>

                      {expanded && (
                        <div className="space-y-4 border-t border-slate-200 px-4 py-4">
                          <TextInput
                            label="Section title"
                            value={section.title}
                            onChange={(value) => updateSection(section.id, { title: value })}
                            maxLength={100}
                          />
                          <label className="flex items-center gap-2 text-sm text-slate-700">
                            <input
                              type="checkbox"
                              checked={section.enabled}
                              onChange={(e) => updateSection(section.id, { enabled: e.target.checked })}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                            Show this section on the landing page
                          </label>
                          <SectionEditor
                            section={section}
                            onChange={(content) => updateSection(section.id, { content })}
                            onUpload={handleUpload}
                          />
                          <button
                            type="button"
                            onClick={() => removeSection(section.id)}
                            className="text-sm font-medium text-red-600 hover:underline"
                          >
                            Remove section
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {availableTypes.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium text-slate-600">Add a section</p>
                    <div className="flex flex-wrap gap-2">
                      {availableTypes.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => addSection(type)}
                          className="rounded-full border border-indigo-300 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                          + {SECTION_TYPES[type].label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        <section className={`${mobileView === "preview" ? "block" : "hidden"} lg:block`}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Live preview</h2>
            <span className="text-xs text-slate-500">Updates as you type</span>
          </div>
          <div className="max-h-[calc(100vh-11rem)] overflow-y-auto rounded-2xl border border-slate-300 shadow-sm">
            <LandingPageView event={event} config={config} mode="preview" />
          </div>
        </section>
      </div>
    </div>
  );
}