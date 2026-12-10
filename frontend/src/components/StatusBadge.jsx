const STYLES = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-300",
  PUBLISHED: "bg-green-100 text-green-700 ring-green-300",
  CLOSED: "bg-red-100 text-red-700 ring-red-300",
};

const LABELS = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        STYLES[status] || STYLES.DRAFT
      }`}
    >
      {LABELS[status] || status}
    </span>
  );
}