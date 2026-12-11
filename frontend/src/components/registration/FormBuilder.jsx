import { useState } from "react";
import {
  FIELD_ORDER,
  FIELD_TYPES,
  MAX_FIELDS,
  MAX_OPTIONS,
  createField,
} from "../../registration/config.js";

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

const arrowButton =
  "flex h-5 w-6 items-center justify-center rounded text-[10px] text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30";

function OptionsEditor({ options, onChange, minOptions }) {
  const update = (index, value) => onChange(options.map((option, i) => (i === index ? value : option)));
  const remove = (index) => onChange(options.filter((_, i) => i !== index));

  return (
    <div>
      <span className="text-xs font-medium text-slate-600">
        Options (at least {minOptions})
      </span>
      <div className="mt-1 space-y-2">
        {options.map((option, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              value={option}
              maxLength={100}
              placeholder={`Option ${index + 1}`}
              onChange={(event) => update(index, event.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="button"
              disabled={options.length <= 1}
              onClick={() => remove(index)}
              className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={options.length >= MAX_OPTIONS}
        onClick={() => onChange([...options, ""])}
        className="mt-2 text-xs font-semibold text-indigo-700 hover:underline disabled:opacity-50"
      >
        + Add option
      </button>
    </div>
  );
}

export default function FormBuilder({ fields, onChange }) {
  const [expandedId, setExpandedId] = useState(null);

  const update = (id, patch) =>
    onChange(fields.map((field) => (field.id === id ? { ...field, ...patch } : field)));

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const remove = (id) => {
    if (!window.confirm("Remove this field from the registration form?")) return;
    onChange(fields.filter((field) => field.id !== id));
    setExpandedId((current) => (current === id ? null : current));
  };

  const add = (type) => {
    const field = createField(type);
    onChange([...fields, field]);
    setExpandedId(field.id);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
        Full name and email are always collected, so you only need to add your extra questions here.
      </div>

      {fields.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 px-3 py-8 text-center text-sm text-slate-500">
          No custom questions yet. Add one below.
        </p>
      )}

      {fields.map((field, index) => {
        const meta = FIELD_TYPES[field.type];
        const expanded = expandedId === field.id;
        return (
          <div key={field.id} className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 px-3 py-2">
              <div className="flex flex-col">
                <button
                  type="button"
                  aria-label="Move field up"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  className={arrowButton}
                >
                  &#9650;
                </button>
                <button
                  type="button"
                  aria-label="Move field down"
                  disabled={index === fields.length - 1}
                  onClick={() => move(index, 1)}
                  className={arrowButton}
                >
                  &#9660;
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{field.label.trim() || "Untitled question"}</p>
                <p className="text-xs text-slate-500">
                  {meta.label}
                  {field.required && " \u00b7 Required"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpandedId(expanded ? null : field.id)}
                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {expanded ? "Close" : "Edit"}
              </button>
            </div>

            {expanded && (
              <div className="space-y-4 border-t border-slate-200 px-4 py-4">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">Question label</span>
                  <input
                    type="text"
                    value={field.label}
                    maxLength={100}
                    onChange={(event) => update(field.id, { label: event.target.value })}
                    placeholder="e.g. T-shirt size"
                    className={inputClass}
                  />
                </label>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(event) => update(field.id, { required: event.target.checked })}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Required
                </label>

                {meta.hasPlaceholder && (
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      {field.type === "DROPDOWN" ? "Prompt text (optional)" : "Placeholder (optional)"}
                    </span>
                    <input
                      type="text"
                      value={field.placeholder}
                      maxLength={100}
                      onChange={(event) => update(field.id, { placeholder: event.target.value })}
                      className={inputClass}
                    />
                  </label>
                )}

                {meta.hasRange && (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Minimum (optional)</span>
                      <input
                        type="number"
                        step="any"
                        value={field.min}
                        onChange={(event) => update(field.id, { min: event.target.value })}
                        className={inputClass}
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Maximum (optional)</span>
                      <input
                        type="number"
                        step="any"
                        value={field.max}
                        onChange={(event) => update(field.id, { max: event.target.value })}
                        className={inputClass}
                      />
                    </label>
                  </div>
                )}

                {meta.hasOptions && (
                  <OptionsEditor
                    options={field.options}
                    minOptions={meta.minOptions}
                    onChange={(options) => update(field.id, { options })}
                  />
                )}

                <button
                  type="button"
                  onClick={() => remove(field.id)}
                  className="text-sm font-medium text-red-600 hover:underline"
                >
                  Remove field
                </button>
              </div>
            )}
          </div>
        );
      })}

      <div>
        <p className="mb-2 text-xs font-medium text-slate-600">
          Add a question ({fields.length}/{MAX_FIELDS})
        </p>
        <div className="flex flex-wrap gap-2">
          {FIELD_ORDER.map((type) => (
            <button
              key={type}
              type="button"
              disabled={fields.length >= MAX_FIELDS}
              onClick={() => add(type)}
              className="rounded-full border border-indigo-300 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              + {FIELD_TYPES[type].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}