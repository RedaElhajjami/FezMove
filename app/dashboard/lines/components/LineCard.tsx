import { Ligne } from "@/types/ligne";

export default function LineCard({ line }: { line: Ligne }) {
  return (
    <div className="bg-white p-6 rounded-lg shadow border-l-4"
      style={{ borderColor: line.couleur }}>

      <h2 className="text-xl font-bold text-primary">
        {line.nom}
      </h2>

      <p className="text-gray-600">
        Ligne: {line.numero}
      </p>

      {line.description && (
        <p className="text-sm text-gray-500 mt-2">
          {line.description}
        </p>
      )}
    </div>
  );
}