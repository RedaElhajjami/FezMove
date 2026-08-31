
import Link from "next/link";
import type { Notification } from "@/types/user";
import EmptyState from "./EmptyState";
import PushToggle from "./PushToggle";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Props = {
  notifications: Notification[];
  onMarkRead: () => void;
};

export default function NotificationsPanel({ notifications, onMarkRead }: Props) {
  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-xl" style={{ color: BLEU }}>
          Notifications
        </h2>
        <button onClick={onMarkRead} className="text-xs font-semibold" style={{ color: ORANGE }}>
          Tout lire
        </button>
      </div>

      <div className="mb-4">
        <PushToggle />
      </div>

      {notifications.length === 0 ? (
        <EmptyState text="Aucune notification." />
      ) : (
        <div className="space-y-3">
          {notifications.slice(0, 5).map((item) => (
            <div
              key={item.id}
              className={`rounded-lg border p-3 ${
                item.lu
                  ? "border-slate-200 bg-white"
                  : "border-orange-200 bg-orange-50"
              }`}
            >
              <p className="font-semibold text-sm text-slate-800">{item.titre}</p>
              <p className="text-xs text-slate-500 mt-1">{item.message}</p>
            </div>
          ))}
        </div>
      )}

      <Link
        href="/user/notifications"
        className="mt-4 block text-center text-xs font-semibold"
        style={{ color: ORANGE }}
      >
        Voir toutes les notifications
      </Link>
    </section>
  );
}