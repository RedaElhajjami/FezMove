import MapView from "../../components/MapView";
import AdminMapView from "../../components/map/AdminMapView";
export default function DashboardMapCard() {
  return (
    <section className="lg:col-span-2 bg-white rounded-lg shadow-sm p-4 md:p-6 border border-slate-200 border-l-4 border-l-[#FB923C]">
      <div className="mb-4">
        <h2 className="text-xl md:text-2xl font-bold text-[#062350]">Suivi des bus en direct</h2>
        <p className="text-gray-600 text-sm mt-1">
          Positions GPS des bus et arrets du reseau FezMove.
        </p>
      </div>

      <div className="bg-gray-100 rounded-lg h-80 md:h-96 overflow-hidden">
        <AdminMapView />
      </div>
    </section>
  );
}
