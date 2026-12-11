import { uid } from "../landing/config.js";

export const MAX_FIELDS = 30;
export const MAX_OPTIONS = 30;

export const FIELD_TYPES = {
  TEXT: { label: "Text", hasOptions: false, hasRange: false, hasPlaceholder: true, minOptions: 0 },
  NUMBER: { label: "Number", hasOptions: false, hasRange: true, hasPlaceholder: true, minOptions: 0 },
  DROPDOWN: { label: "Dropdown", hasOptions: true, hasRange: false, hasPlaceholder: true, minOptions: 2 },
  RADIO: { label: "Radio buttons", hasOptions: true, hasRange: false, hasPlaceholder: false, minOptions: 2 },
  CHECKBOX: { label: "Checkboxes", hasOptions: true, hasRange: false, hasPlaceholder: false, minOptions: 1 },
  DATE: { label: "Date", hasOptions: false, hasRange: false, hasPlaceholder: false, minOptions: 0 },
};

export const FIELD_ORDER = Object.keys(FIELD_TYPES);

export const createField = (type) => ({
  id: uid(),
  type,
  label: "",
  required: false,
  placeholder: "",
  options:
    type === "CHECKBOX" ? ["Option 1"] : FIELD_TYPES[type].hasOptions ? ["Option 1", "Option 2"] : [],
  min: "",
  max: "",
});

/** Server config -> editable builder state (no nulls, numbers as strings for inputs). */
export const fieldsFromServer = (config) =>
  (config?.fields || []).map((field) => ({
    id: field.id,
    type: field.type,
    label: field.label ?? "",
    required: Boolean(field.required),
    placeholder: field.placeholder ?? "",
    options: Array.isArray(field.options) ? field.options : [],
    min: field.min === null || field.min === undefined ? "" : String(field.min),
    max: field.max === null || field.max === undefined ? "" : String(field.max),
  }));

const toNumberOrNull = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** Builder state -> clean payload (also used to feed the live preview). */
export const fieldsToPayload = (fields) => ({
  fields: fields.map((field) => {
    const meta = FIELD_TYPES[field.type];
    return {
      id: field.id,
      type: field.type,
      label: field.label.trim(),
      required: Boolean(field.required),
      placeholder: meta.hasPlaceholder && field.placeholder.trim() ? field.placeholder.trim() : null,
      options: meta.hasOptions
        ? field.options.map((option) => option.trim()).filter((option) => option !== "")
        : [],
      min: meta.hasRange ? toNumberOrNull(field.min) : null,
      max: meta.hasRange ? toNumberOrNull(field.max) : null,
    };
  }),
});

/** Returns the first problem found as a message, or an empty string when the form is valid. */
export const validateFields = (fields) => {
  const labels = new Set();

  for (let i = 0; i < fields.length; i += 1) {
    const field = fields[i];
    const meta = FIELD_TYPES[field.type];
    const label = field.label.trim();
    const where = label ? `"${label}"` : `Field ${i + 1}`;

    if (!label) return `Field ${i + 1} needs a label.`;
    const key = label.toLowerCase();
    if (labels.has(key)) return `Two fields have the same label: "${label}".`;
    labels.add(key);

    if (meta.hasOptions) {
      const options = field.options.map((option) => option.trim());
      if (options.some((option) => option === "")) return `${where}: remove or fill in empty options.`;
      if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
        return `${where}: options must be unique.`;
      }
      if (options.length < meta.minOptions) {
        return `${where} needs at least ${meta.minOptions} option${meta.minOptions === 1 ? "" : "s"}.`;
      }
    }

    if (meta.hasRange) {
      const min = toNumberOrNull(field.min);
      const max = toNumberOrNull(field.max);
      if (field.min !== "" && min === null) return `${where}: minimum must be a number.`;
      if (field.max !== "" && max === null) return `${where}: maximum must be a number.`;
      if (min !== null && max !== null && min > max) {
        return `${where}: minimum cannot be greater than maximum.`;
      }
    }
  }
  return "";
};