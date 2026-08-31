import Link from "next/link";
import { Navigation, UserCircle } from "lucide-react";
import type { User } from "@/types/user";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Props = {
  user: User;
};

export default function WelcomeBanner({ user }: Props) {
  return (
    <div className="rounded-lg p-6 text-white" style={{ backgroundColor: BLEU }}>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{ backgroundColor: ORANGE }}
          >
            <UserCircle size={34} />
          </div>
          <div>
            <p className="text-sm text-blue-100">Bienvenue</p>
            <h1 className="text-2xl md:text-3xl font-bold">
              {user.prenom} {user.nom}
            </h1>
            <p className="text-blue-100 text-sm">{user.email}</p>
          </div>
        </div>

        <Link
          href="/user/search"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-bold text-white"
          style={{ backgroundColor: ORANGE }}
        >
          <Navigation size={17} />
          Voir tous les trajets disponibles
        </Link>
      </div>
    </div>
  );
}