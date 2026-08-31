import { Clock } from "lucide-react";

type Props = {
  text: string;
};

export default function EmptyState({ text }: Props) {
  return (
    <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center">
      <Clock size={24} className="mx-auto text-slate-400 mb-2" />
      <p className="text-sm text-slate-500">{text}</p>
    </div>
  );
}