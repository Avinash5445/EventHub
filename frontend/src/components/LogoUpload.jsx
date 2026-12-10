import { useEffect, useRef, useState } from "react";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function LogoUpload({ file, onChange, error }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleSelect = (event) => {
    const selected = event.target.files?.[0];
    setLocalError("");
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setLocalError("Please choose a PNG, JPEG or WebP image.");
      event.target.value = "";
      return;
    }
    if (selected.size > MAX_SIZE_BYTES) {
      setLocalError("Image must be 5MB or smaller.");
      event.target.value = "";
      return;
    }
    onChange(selected);
  };

  const handleRemove = () => {
    onChange(null);
    setLocalError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const shownError = localError || error;

  return (
    <div>
      <span className="block text-sm font-medium text-slate-700">Organization logo</span>
      <div className="mt-1 flex items-center gap-4">
        <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-100">
          {preview ? (
            <img src={preview} alt="Logo preview" className="h-full w-full object-cover" />
          ) : (
            <span className="text-xs text-slate-400">No logo</span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleSelect}
            className="hidden"
            id="logo"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {file ? "Change" : "Upload"}
            </button>
            {file && (
              <button
                type="button"
                onClick={handleRemove}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Remove
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">PNG, JPEG or WebP, up to 5MB.</p>
        </div>
      </div>
      {shownError && <p className="mt-1 text-xs text-red-600">{shownError}</p>}
    </div>
  );
}