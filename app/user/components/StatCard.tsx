import { type LucideIcon } from "lucide-react";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Props = {
  icon: LucideIcon;
  label: string;
  value: number;
};

export default function StatCard({ icon: Icon, label, value }: Props) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
      <Icon size={24} style={{ color: ORANGE }} />
      <p className="text-2xl font-bold mt-3" style={{ color: BLEU }}>
        {value}
      </p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}