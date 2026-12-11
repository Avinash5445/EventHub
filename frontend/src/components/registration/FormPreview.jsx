import { useState } from "react";
import { validateAnswers } from "../../registration/validate.js";
import DynamicFormField from "./DynamicFormField.jsx";

const disabledInput =
  "mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400";

/** Interactive preview of the attendee form. Nothing is submitted. */
export default function FormPreview({ fields }) {
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});

  const setAnswer = (id, value) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const handleTest = (event) => {
    event.preventDefault();
    setErrors(validateAnswers(fields, answers));
  };

  return (
    <form onSubmit={handleTest} noValidate className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
      <div>
        <span className="block text-sm font-medium text-slate-700">
          Full name<span className="text-red-500"> *</span>
        </span>
        <input disabled placeholder="Attendee's full name" className={disabledInput} />
      </div>
      <div>
        <span className="block text-sm font-medium text-slate-700">
          Email<span className="text-red-500"> *</span>
        </span>
        <input disabled placeholder="attendee@example.com" className={disabledInput} />
      </div>

      {fields.map((field) => (
        <DynamicFormField
          key={field.id}
          field={field}
          value={answers[field.id]}
          onChange={(value) => setAnswer(field.id, value)}
          error={errors[field.id]}
        />
      ))}

      <button
        type="submit"
        className="w-full rounded-lg border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
      >
        Test validation
      </button>
      <p className="text-center text-xs text-slate-500">Preview only. Nothing is submitted.</p>
    </form>
  );
}