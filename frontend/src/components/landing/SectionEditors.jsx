import { useRef, useState } from "react";
import { assetUrl, parseApiError } from "../../api/axios.js";
import { uid } from "../../landing/config.js";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

export function TextInput({ label, value, onChange, placeholder, maxLength, type = "text" }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <input
        type={type}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className={inputClass}
      />
    </label>
  );
}

function TextArea({ label, value, onChange, placeholder, maxLength, rows = 4 }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <textarea
        rows={rows}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className={inputClass}
      />
    </label>
  );
}

function ImageField({ label, value, onChange, onUpload }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const src = assetUrl(value);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please choose a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError("Image must be 5MB or smaller.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const url = await onUpload(file);
      onChange(url);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <div className="mt-1 flex items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-100">
          {src ? (
            <img src={src} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[10px] text-slate-400">No image</span>
          )}
        </div>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {uploading ? "Uploading..." : value ? "Change" : "Upload"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              Remove
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function FieldRenderer({ field, value, onChange, onUpload }) {
  if (field.kind === "image") {
    return <ImageField label={field.label} value={value} onChange={onChange} onUpload={onUpload} />;
  }
  if (field.kind === "textarea") {
    return (
      <TextArea
        label={field.label}
        value={value}
        onChange={onChange}
        placeholder={field.placeholder}
        maxLength={field.maxLength}
        rows={3}
      />
    );
  }
  return (
    <TextInput
      label={field.label}
      value={value}
      onChange={onChange}
      placeholder={field.placeholder}
      maxLength={field.maxLength}
      type={field.kind === "email" ? "email" : "text"}
    />
  );
}

const smallButton =
  "rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

function ListEditor({ items, onChange, fields, itemLabel, addLabel, maxItems, onUpload }) {
  const list = Array.isArray(items) ? items : [];

  const update = (index, patch) =>
    onChange(list.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const remove = (index) => onChange(list.filter((_, i) => i !== index));

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = () => {
    const blank = { id: uid() };
    fields.forEach((field) => {
      blank[field.name] = "";
    });
    onChange([...list, blank]);
  };

  return (
    <div className="space-y-3">
      {list.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-500">
          No {itemLabel.toLowerCase()}s added yet.
        </p>
      )}

      {list.map((item, index) => (
        <div key={item.id || index} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              {itemLabel} {index + 1}
            </span>
            <div className="flex gap-1">
              <button type="button" className={smallButton} disabled={index === 0} onClick={() => move(index, -1)}>
                Up
              </button>
              <button
                type="button"
                className={smallButton}
                disabled={index === list.length - 1}
                onClick={() => move(index, 1)}
              >
                Down
              </button>
              <button
                type="button"
                className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                onClick={() => remove(index)}
              >
                Remove
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {fields.map((field) => (
              <FieldRenderer
                key={field.name}
                field={field}
                value={item[field.name]}
                onChange={(value) => update(index, { [field.name]: value })}
                onUpload={onUpload}
              />
            ))}
          </div>
        </div>
      ))}

      <button
        type="button"
        disabled={list.length >= maxItems}
        onClick={add}
        className="w-full rounded-lg border border-dashed border-indigo-300 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        + {addLabel}
        {list.length >= maxItems ? ` (limit ${maxItems} reached)` : ""}
      </button>
    </div>
  );
}

const SCHEDULE_FIELDS = [
  { name: "day", label: "Day (optional)", kind: "text", placeholder: "Day 1", maxLength: 40 },
  { name: "time", label: "Time", kind: "text", placeholder: "09:00 AM", maxLength: 40 },
  { name: "title", label: "Session title", kind: "text", maxLength: 150 },
  { name: "description", label: "Description", kind: "textarea", maxLength: 500 },
];

const SPEAKER_FIELDS = [
  { name: "photoUrl", label: "Photo", kind: "image" },
  { name: "name", label: "Name", kind: "text", maxLength: 100 },
  { name: "role", label: "Role / company", kind: "text", placeholder: "CTO, Acme Inc.", maxLength: 150 },
  { name: "bio", label: "Short bio", kind: "textarea", maxLength: 600 },
];

const SPONSOR_FIELDS = [
  { name: "logoUrl", label: "Logo", kind: "image" },
  { name: "name", label: "Name", kind: "text", maxLength: 100 },
  { name: "tier", label: "Tier (optional)", kind: "text", placeholder: "Gold", maxLength: 50 },
  { name: "website", label: "Website", kind: "text", placeholder: "https://example.com", maxLength: 300 },
];

const FAQ_FIELDS = [
  { name: "question", label: "Question", kind: "text", maxLength: 200 },
  { name: "answer", label: "Answer", kind: "textarea", maxLength: 1000 },
];

export default function SectionEditor({ section, onChange, onUpload }) {
  const content = section.content || {};
  const set = (patch) => onChange({ ...content, ...patch });

  switch (section.type) {
    case "ABOUT":
      return (
        <div className="space-y-3">
          <ImageField
            label="Image (optional)"
            value={content.imageUrl}
            onChange={(value) => set({ imageUrl: value })}
            onUpload={onUpload}
          />
          <TextArea
            label="About text"
            value={content.text}
            onChange={(value) => set({ text: value })}
            maxLength={5000}
            rows={7}
          />
        </div>
      );

    case "SCHEDULE":
      return (
        <ListEditor
          items={content.items}
          onChange={(items) => set({ items })}
          fields={SCHEDULE_FIELDS}
          itemLabel="Session"
          addLabel="Add session"
          maxItems={60}
          onUpload={onUpload}
        />
      );

    case "SPEAKERS":
      return (
        <ListEditor
          items={content.items}
          onChange={(items) => set({ items })}
          fields={SPEAKER_FIELDS}
          itemLabel="Speaker"
          addLabel="Add speaker"
          maxItems={30}
          onUpload={onUpload}
        />
      );

    case "SPONSORS":
      return (
        <ListEditor
          items={content.items}
          onChange={(items) => set({ items })}
          fields={SPONSOR_FIELDS}
          itemLabel="Sponsor"
          addLabel="Add sponsor"
          maxItems={40}
          onUpload={onUpload}
        />
      );

    case "FAQS":
      return (
        <ListEditor
          items={content.items}
          onChange={(items) => set({ items })}
          fields={FAQ_FIELDS}
          itemLabel="Question"
          addLabel="Add question"
          maxItems={30}
          onUpload={onUpload}
        />
      );

    case "VENUE":
      return (
        <div className="space-y-3">
          <TextInput label="Venue name" value={content.name} onChange={(v) => set({ name: v })} maxLength={255} />
          <TextInput label="Address" value={content.address} onChange={(v) => set({ address: v })} maxLength={300} />
          <TextInput
            label="Map link"
            value={content.mapUrl}
            onChange={(v) => set({ mapUrl: v })}
            placeholder="https://maps.google.com/..."
            maxLength={500}
          />
          <TextArea
            label="Travel notes"
            value={content.notes}
            onChange={(v) => set({ notes: v })}
            maxLength={1000}
            rows={3}
          />
        </div>
      );

    case "CONTACT":
      return (
        <div className="space-y-3">
          <TextInput
            label="Email"
            type="email"
            value={content.email}
            onChange={(v) => set({ email: v })}
            maxLength={190}
          />
          <TextInput label="Phone" value={content.phone} onChange={(v) => set({ phone: v })} maxLength={30} />
          <TextInput
            label="Website"
            value={content.website}
            onChange={(v) => set({ website: v })}
            placeholder="https://example.com"
            maxLength={300}
          />
          <TextArea label="Notes" value={content.notes} onChange={(v) => set({ notes: v })} maxLength={500} rows={3} />
        </div>
      );

    default:
      return null;
  }
}