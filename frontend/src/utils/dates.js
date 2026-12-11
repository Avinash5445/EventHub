const pad = (value) => String(value).padStart(2, "0");

/** "YYYY-MM-DD" in the viewer's local time zone (used for the date-range filter). */
export const toLocalDateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** "YYYY-MM-DD HH:mm:ss" in local time, a format spreadsheets understand. */
export const formatCsvDateTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${toLocalDateKey(value)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds()
  )}`;
};