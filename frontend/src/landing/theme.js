export const FONT_OPTIONS = [
  {
    value: "SANS",
    label: "Modern Sans",
    stack: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  {
    value: "SERIF",
    label: "Classic Serif",
    stack: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  },
  {
    value: "MONO",
    label: "Technical Mono",
    stack: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
  },
  {
    value: "ROUNDED",
    label: "Friendly Rounded",
    stack:
      'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", Quicksand, Nunito, "Segoe UI", sans-serif',
  },
];

export const fontStack = (key) =>
  (FONT_OPTIONS.find((font) => font.value === key) || FONT_OPTIONS[0]).stack;

const hexToRgb = (hex) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!match) return { r: 0, g: 0, b: 0 };
  const value = parseInt(match[1], 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
};

const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));

const rgbToHex = ({ r, g, b }) =>
  "#" +
  [r, g, b]
    .map((channel) => clamp(channel).toString(16).padStart(2, "0"))
    .join("");

/** Positive percent lightens, negative percent darkens. */
export const shade = (hex, percent) => {
  const { r, g, b } = hexToRgb(hex);
  const target = percent < 0 ? 0 : 255;
  const amount = Math.abs(percent) / 100;
  return rgbToHex({
    r: r + (target - r) * amount,
    g: g + (target - g) * amount,
    b: b + (target - b) * amount,
  });
};

/** Returns a readable foreground color (dark or white) for text placed on the given color. */
export const readableTextOn = (hex) => {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#111827" : "#ffffff";
};

export const isSafeHttpUrl = (value) => /^https?:\/\/[^\s<>"']+$/i.test(value || "");