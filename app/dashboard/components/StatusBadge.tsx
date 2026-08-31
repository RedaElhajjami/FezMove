import { AlertCircle, CheckCircle, Wrench } from "lucide-react";

type StatusBadgeProps = {
  label: string;
  tone: "success" | "warning" | "muted";
};

const toneClasses: Record<StatusBadgeProps["tone"], string> = {
  success: "bg-green-500",
  warning: "bg-orange-500",
  muted: "bg-slate-500",
};

export default function StatusBadge({ label, tone }: StatusBadgeProps) {
  const Icon = tone === "success" ? CheckCircle : tone === "warning" ? Wrench : AlertCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white ${toneClasses[tone]}`}>
      <Icon size={14} />
      {label}
    </span>
  );
}
