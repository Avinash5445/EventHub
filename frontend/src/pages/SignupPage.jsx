import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { parseApiError } from "../api/axios.js";
import Alert from "../components/Alert.jsx";
import FormInput from "../components/FormInput.jsx";
import LogoUpload from "../components/LogoUpload.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_REGEX = /^\+?[0-9 ()-]{7,20}$/;

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    description: "",
  });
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
    if (!form.name.trim()) next.name = "Organization name is required";
    if (!form.email.trim()) next.email = "Email is required";
    else if (!EMAIL_REGEX.test(form.email.trim())) next.email = "Enter a valid email address";

    const phone = form.phone.trim();
    if (!phone) {
      next.phone = "Phone number is required";
    } else if (!PHONE_CHARS_REGEX.test(phone)) {
      next.phone = "Enter a valid phone number";
    } else {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        next.phone = "Phone number must have 7 to 15 digits";
      }
    }

    if (!form.password) next.password = "Password is required";
    else if (form.password.length < 8) next.password = "Password must be at least 8 characters";
    if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match";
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
    formData.append("name", form.name.trim());
    formData.append("email", form.email.trim());
    formData.append("phone", form.phone.trim());
    formData.append("password", form.password);
    formData.append("description", form.description.trim());
    if (logo) formData.append("logo", logo);

    setSubmitting(true);
    try {
      await signup(formData);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      const parsed = parseApiError(error);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-indigo-600">EventHub</h1>
          <p className="mt-2 text-sm text-slate-600">Create your organization account</p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200"
        >
          <Alert>{serverError}</Alert>

          <FormInput
            label="Organization name"
            name="name"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            placeholder="Acme Events Co."
            maxLength={150}
            required
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormInput
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              placeholder="contact@acme.com"
              maxLength={190}
              required
            />
            <FormInput
              label="Phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
              placeholder="+91 98765 43210"
              maxLength={20}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormInput
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              placeholder="Min. 8 characters"
              maxLength={72}
              required
            />
            <FormInput
              label="Confirm password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
              placeholder="Repeat password"
              maxLength={72}
              required
            />
          </div>

          <FormInput
            label="Description"
            name="description"
            multiline
            rows={3}
            value={form.description}
            onChange={handleChange}
            error={errors.description}
            placeholder="Tell attendees who you are (optional)"
            maxLength={1000}
          />

          <LogoUpload file={logo} onChange={setLogo} error={errors.logo} />

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>

          <p className="text-center text-sm text-slate-600">
            Already registered?{" "}
            <Link to="/login" className="font-medium text-indigo-600 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}