import type { LucideIcon } from "lucide-react";
import { Plus } from "lucide-react";

type PageHeaderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
};

export default function PageHeader({
  title,
  description,
  icon: Icon,
  actionLabel,
  onAction,
}: PageHeaderProps) {
  return (
    <section className="rounded-lg p-5 md:p-8 text-white shadow-sm bg-[#062350]">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex h-12 w-12 items-center justify-center rounded-lg bg-white/10">
            <Icon size={28} className="text-[#FB923C]" />
          </div>
          <div>
            <h1 className="text-2xl md:text-4xl font-bold">{title}</h1>
            <p className="text-blue-100 mt-2">{description}</p>
          </div>
        </div>

        {actionLabel && onAction && (
          <button
            onClick={onAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FB923C] px-5 py-3 font-bold text-white transition hover:opacity-90"
          >
            <Plus size={18} />
            {actionLabel}
          </button>
        )}
      </div>
    </section>
  );
}
