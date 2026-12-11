const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

/**
 * Escapes one CSV cell. Text that starts with = + - @ (which spreadsheet apps would run
 * as a formula) is prefixed with a quote, so exported data can never execute anything.
 */
const escapeCell = (value) => {
  let text = value === null || value === undefined ? "" : String(value);
  if (FORMULA_PREFIX.test(text) && !PLAIN_NUMBER.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

/** columns: [{ header: string, value: (row) => any }] */
export const toCsv = (columns, rows) => {
  const lines = [columns.map((column) => escapeCell(column.header)).join(",")];
  rows.forEach((row) => {
    lines.push(columns.map((column) => escapeCell(column.value(row))).join(","));
  });
  return lines.join("\r\n");
};

export const downloadCsv = (filename, content) => {
  // The BOM makes Excel open UTF-8 files (names with accents, Hindi, etc.) correctly.
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const csvFilename = (title) => {
  const slug =
    String(title || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "event";
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  return `${slug}-participants-${stamp}.csv`;
};