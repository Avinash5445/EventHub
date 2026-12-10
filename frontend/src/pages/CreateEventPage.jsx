import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { parseApiError } from "../api/axios.js";
import { createEvent } from "../api/eventService.js";
import Alert from "../components/Alert.jsx";
import FormInput from "../components/FormInput.jsx";
import ImageUpload from "../components/ImageUpload.jsx";

export default function CreateEventPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    venue: "",
    startDateTime: "",
    endDateTime: "",
  });
  const [banner, setBanner] = useState(null);
  const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.title.trim()) next.title = "Title is required";
    if (!form.description.trim()) next.description = "Description is required";
    if (!form.venue.trim()) next.venue = "Venue is required";
    if (!form.startDateTime) next.startDateTime = "Start date and time is required";
    if (!form.endDateTime) next.endDateTime = "End date and time is required";
    if (
      form.startDateTime &&
      form.endDateTime &&
      new Date(form.endDateTime) <= new Date(form.startDateTime)
    ) {
      next.endDateTime = "End must be after the start";
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const formData = new FormData();
    formData.append("title", form.title.trim());
    formData.append("description", form.description.trim());
    formData.append("venue", form.venue.trim());
    formData.append("startDateTime", form.startDateTime);
    formData.append("endDateTime", form.endDateTime);
    if (banner) formData.append("banner", banner);
    if (logo) formData.append("logo", logo);

    setSubmitting(true);
    try {
      const created = await createEvent(formData);
      navigate("/dashboard", {
        replace: true,
        state: { flash: `Event "${created.title}" was created as a draft.` },
      });
    } catch (error) {
      const parsed = parseApiError(error);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <Link to="/dashboard" className="text-sm font-medium text-indigo-600 hover:underline">
          &larr; Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Create event</h1>
        <p className="mt-1 text-sm text-slate-600">
          Start with the basics. New events are saved as drafts.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200"
      >
        <Alert>{serverError}</Alert>

        <FormInput
          label="Event title"
          name="title"
          value={form.title}
          onChange={handleChange}
          error={errors.title}
          placeholder="Annual Tech Summit 2027"
          maxLength={150}
          required
        />

        <FormInput
          label="Description"
          name="description"
          multiline
          rows={5}
          value={form.description}
          onChange={handleChange}
          error={errors.description}
          placeholder="What is this event about?"
          maxLength={5000}
          required
        />

        <FormInput
          label="Venue"
          name="venue"
          value={form.venue}
          onChange={handleChange}
          error={errors.venue}
          placeholder="Convention Center, Varanasi (or an online link)"
          maxLength={255}
          required
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormInput
            label="Starts"
            name="startDateTime"
            type="datetime-local"
            value={form.startDateTime}
            onChange={handleChange}
            error={errors.startDateTime}
            required
          />
          <FormInput
            label="Ends"
            name="endDateTime"
            type="datetime-local"
            value={form.endDateTime}
            onChange={handleChange}
            error={errors.endDateTime}
            required
          />
        </div>

        <ImageUpload
          label="Event banner (optional)"
          hint="Wide image works best. PNG, JPEG or WebP, up to 5MB."
          variant="banner"
          file={banner}
          onChange={setBanner}
          error={errors.banner}
        />

        <ImageUpload
          label="Event logo (optional)"
          variant="square"
          file={logo}
          onChange={setLogo}
          error={errors.logo}
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/dashboard"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create event"}
          </button>
        </div>
      </form>
    </div>
  );
}