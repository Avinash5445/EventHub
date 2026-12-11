const baseInput =
  "mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-2";

const stateClass = (error) =>
  error
    ? "border-red-400 focus:border-red-500 focus:ring-red-200"
    : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200";

const numberAttr = (value) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

/**
 * Renders one custom registration question.
 * value: string for TEXT / NUMBER / DATE / DROPDOWN / RADIO, string[] for CHECKBOX.
 * Reused by the builder preview now and by the public registration form in Step 5.
 */
export default function DynamicFormField({ field, value, onChange, error, disabled = false }) {
  const inputId = `field-${field.id}`;
  const labelText = field.label || "(Untitled question)";
  const requiredMark = field.required ? <span className="text-red-500"> *</span> : null;
  const options = Array.isArray(field.options) ? field.options : [];

  if (field.type === "RADIO") {
    return (
      <fieldset>
        <legend className="block text-sm font-medium text-slate-700">
          {labelText}
          {requiredMark}
        </legend>
        <div className="mt-2 space-y-2">
          {options.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name={inputId}
                value={option}
                checked={value === option}
                disabled={disabled}
                onChange={() => onChange(option)}
                className="h-4 w-4 border-slate-300 text-indigo-600"
              />
              {option}
            </label>
          ))}
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </fieldset>
    );
  }

  if (field.type === "CHECKBOX") {
    const selected = Array.isArray(value) ? value : [];
    const toggle = (option) =>
      onChange(
        selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]
      );

    return (
      <fieldset>
        <legend className="block text-sm font-medium text-slate-700">
          {labelText}
          {requiredMark}
        </legend>
        <div className="mt-2 space-y-2">
          {options.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={selected.includes(option)}
                disabled={disabled}
                onChange={() => toggle(option)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              {option}
            </label>
          ))}
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </fieldset>
    );
  }

  let control;
  if (field.type === "DROPDOWN") {
    control = (
      <select
        id={inputId}
        value={typeof value === "string" ? value : ""}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${baseInput} ${stateClass(error)}`}
      >
        <option value="">{field.placeholder || "Select an option"}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "NUMBER") {
    control = (
      <input
        id={inputId}
        type="number"
        inputMode="decimal"
        step="any"
        min={numberAttr(field.min)}
        max={numberAttr(field.max)}
        value={typeof value === "string" ? value : ""}
        placeholder={field.placeholder || ""}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${baseInput} ${stateClass(error)}`}
      />
    );
  } else if (field.type === "DATE") {
    control = (
      <input
        id={inputId}
        type="date"
        value={typeof value === "string" ? value : ""}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${baseInput} ${stateClass(error)}`}
      />
    );
  } else {
    control = (
      <input
        id={inputId}
        type="text"
        value={typeof value === "string" ? value : ""}
        placeholder={field.placeholder || ""}
        maxLength={500}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${baseInput} ${stateClass(error)}`}
      />
    );
  }

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
        {labelText}
        {requiredMark}
      </label>
      {control}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}