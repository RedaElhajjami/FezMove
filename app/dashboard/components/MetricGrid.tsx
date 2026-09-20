type Metric = {
  label: string;
  value: string | number;
  tone?: "blue" | "orange" | "green" | "red";
};

type MetricGridProps = {
  title: string;
  metrics: Metric[];
};

const toneClasses: Record<NonNullable<Metric["tone"]>, string> = {
  blue: "text-[#062350]",
  orange: "text-[#FB923C]",
  green: "text-green-500",
  red: "text-red-500",
};

export default function MetricGrid({ title, metrics }: MetricGridProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-xl font-bold text-[#062350] mb-5">{title}</h2>
      <div
        className={`grid grid-cols-2 gap-4 ${
          metrics.length === 5 ? "md:grid-cols-5" : "md:grid-cols-4"
        }`}
      >
        {metrics.map((metric) => (
          <article key={metric.label} className="rounded-lg border border-slate-200 p-4 text-center">
            <p className="text-sm text-slate-500">{metric.label}</p>
            <p className={`mt-2 text-3xl font-bold ${toneClasses[metric.tone ?? "blue"]}`}>
              {metric.value}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
