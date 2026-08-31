import { type LucideIcon } from "lucide-react";

type Props = {
  icon: LucideIcon;
  text: string;
  dark?: boolean;
};

export default function Badge({ icon: Icon, text, dark }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full font-semibold ${
        dark ? "bg-white/10 text-blue-100" : "bg-orange-50 text-orange-700"
      }`}
    >
      <Icon size={12} />
      {text}
    </span>
  );
}