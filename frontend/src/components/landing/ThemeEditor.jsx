import { FONT_OPTIONS } from "../../landing/theme.js";
import { TextInput } from "./SectionEditors.jsx";

const PRIMARY_PRESETS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#a855f7", "#0f172a"];

const PALETTES = [
  { name: "Light", backgroundColor: "#ffffff", textColor: "#0f172a" },
  { name: "Soft", backgroundColor: "#f8fafc", textColor: "#1e293b" },
  { name: "Warm", backgroundColor: "#fffbeb", textColor: "#292524" },
  { name: "Dark", backgroundColor: "#0f172a", textColor: "#f1f5f9" },
];

function ColorField({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-xs text-slate-500">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
        />
      </span>
    </label>
  );
}

export default function ThemeEditor({ config, onChange }) {
  const theme = config.theme;
  const setTheme = (patch) => onChange({ ...config, theme: { ...theme, ...patch } });

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Hero text</h3>
        <TextInput
          label="Tagline"
          value={config.tagline}
          onChange={(value) => onChange({ ...config, tagline: value })}
          placeholder="A one-line pitch for your event"
          maxLength={200}
        />
        <TextInput
          label="Register button label"
          value={config.ctaLabel}
          onChange={(value) => onChange({ ...config, ctaLabel: value })}
          placeholder="Register now"
          maxLength={40}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Colors</h3>
        <ColorField
          label="Primary color"
          value={theme.primaryColor}
          onChange={(value) => setTheme({ primaryColor: value })}
        />
        <div className="flex flex-wrap gap-2">
          {PRIMARY_PRESETS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Use ${color} as primary color`}
              onClick={() => setTheme({ primaryColor: color })}
              className={`h-7 w-7 rounded-full border-2 ${
                theme.primaryColor.toLowerCase() === color ? "border-slate-900" : "border-white ring-1 ring-slate-300"
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>

        <ColorField
          label="Page background"
          value={theme.backgroundColor}
          onChange={(value) => setTheme({ backgroundColor: value })}
        />
        <ColorField
          label="Text color"
          value={theme.textColor}
          onChange={(value) => setTheme({ textColor: value })}
        />

        <div>
          <p className="mb-2 text-xs font-medium text-slate-600">Quick palettes</p>
          <div className="grid grid-cols-4 gap-2">
            {PALETTES.map((palette) => (
              <button
                key={palette.name}
                type="button"
                onClick={() =>
                  setTheme({ backgroundColor: palette.backgroundColor, textColor: palette.textColor })
                }
                className="rounded-lg border border-slate-300 px-2 py-2 text-xs font-semibold"
                style={{ backgroundColor: palette.backgroundColor, color: palette.textColor }}
              >
                {palette.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Font</h3>
        <div className="grid grid-cols-1 gap-2">
          {FONT_OPTIONS.map((font) => (
            <button
              key={font.value}
              type="button"
              onClick={() => setTheme({ fontFamily: font.value })}
              className={`rounded-lg border px-3 py-2 text-left ${
                theme.fontFamily === font.value
                  ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-300"
                  : "border-slate-300 bg-white hover:bg-slate-50"
              }`}
              style={{ fontFamily: font.stack }}
            >
              <span className="block text-sm font-semibold">{font.label}</span>
              <span className="block text-xs text-slate-500">The quick brown fox jumps over the lazy dog</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}