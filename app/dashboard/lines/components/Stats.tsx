import { Ligne } from "@/types/ligne";

export default function Stats({ lines }: { lines: Ligne[] }) {
  return (
    <div className="bg-white p-6 rounded-lg shadow grid grid-cols-3 text-center">

      <div>
        <p>Total Lines</p>
        <p className="font-bold">{lines.length}</p>
      </div>

      <div>
        <p>With Description</p>
        <p className="font-bold">
          {lines.filter(l => l.description).length}
        </p>
      </div>

      <div>
        <p>Unique Colors</p>
        <p className="font-bold">
          {new Set(lines.map(l => l.couleur)).size}
        </p>
      </div>

    </div>
  );
}