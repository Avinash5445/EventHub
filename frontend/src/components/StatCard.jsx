const TONES = {
  indigo: "bg-indigo-50 text-indigo-700",
  green: "bg-green-50 text-green-700",
  amber: "bg-amber-50 text-amber-700",
  slate: "bg-slate-100 text-slate-700",
  red: "bg-red-50 text-red-700",
};

export default function StatCard({ label, value, tone = "indigo" }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p
        className={`mt-2 inline-block rounded-lg px-2.5 py-1 text-3xl font-bold ${
          TONES[tone] || TONES.indigo
        }`}
      >
        {value}
      </p>
    </div>
  );
}