export const TEXT_ANSWER_MAX = 500;

/**
 * Validates attendee answers against the form definition (the clean payload shape).
 * Returns an object { [fieldId]: message }. Empty object = valid.
 * Step 5 reuses this for the public registration form; the server re-validates everything.
 */
export const validateAnswers = (fields, answers) => {
  const errors = {};

  fields.forEach((field) => {
    const raw = answers[field.id];
    const label = field.label || "This field";

    if (field.type === "CHECKBOX") {
      const selected = Array.isArray(raw) ? raw : [];
      if (field.required && selected.length === 0) {
        errors[field.id] = `${label} is required`;
      } else if (selected.some((option) => !field.options.includes(option))) {
        errors[field.id] = "Please choose valid options";
      }
      return;
    }

    const value = typeof raw === "string" ? raw.trim() : "";
    if (!value) {
      if (field.required) errors[field.id] = `${label} is required`;
      return;
    }

    switch (field.type) {
      case "TEXT":
        if (value.length > TEXT_ANSWER_MAX) {
          errors[field.id] = `Must be at most ${TEXT_ANSWER_MAX} characters`;
        }
        break;
      case "NUMBER": {
        const number = Number(value);
        if (!Number.isFinite(number)) {
          errors[field.id] = "Enter a valid number";
        } else if (typeof field.min === "number" && number < field.min) {
          errors[field.id] = `Must be at least ${field.min}`;
        } else if (typeof field.max === "number" && number > field.max) {
          errors[field.id] = `Must be at most ${field.max}`;
        }
        break;
      }
      case "DROPDOWN":
      case "RADIO":
        if (!field.options.includes(value)) errors[field.id] = "Please choose a valid option";
        break;
      case "DATE":
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
          errors[field.id] = "Enter a valid date";
        }
        break;
      default:
        break;
    }
  });

  return errors;
};