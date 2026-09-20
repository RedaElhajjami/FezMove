import { Marker } from 'react-map-gl/maplibre'
import Image from 'next/image'

const isValidCoord = (lng: number, lat: number) =>
  Number.isFinite(lng) && Number.isFinite(lat)

const MyMarker = ({
  longitude,
  latitude,
  color,
  image,
  children,
  onClick,
  zIndex,
}: {
  longitude: number
  latitude: number
  color: string
  image?: string
  children?: React.ReactNode
  onClick?: () => void
  /** Ordre d'empilement : les marqueurs importants (depart, arrivee) passent au-dessus des bus. */
  zIndex?: number
}) => {
  // ❌ STOP RENDER if invalid coords
  if (!isValidCoord(longitude, latitude)) return null

  return (
    <Marker
      longitude={longitude}
      latitude={latitude}
      onClick={onClick}
      style={zIndex != null ? { zIndex } : undefined}
    >
      {children ?? (
        <div className="flex flex-col items-center cursor-pointer">
          <div
            className="w-11 h-11 rounded-[50%_50%_50%_0] -rotate-45 flex justify-center items-center border-2 border-white shadow-lg overflow-hidden"
            style={{ backgroundColor: color }}
          >
            <div className="rotate-45 bg-white rounded-full">
              {image && (
                <Image
                  src={image}
                  alt="marker"
                  width={30}
                  height={30}
                  className="rounded-full object-cover h-7 w-7"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </Marker>
  )
}

export default MyMarker