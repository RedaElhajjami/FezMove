'use client'

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import Map, { Layer, NavigationControl, Popup, Source } from 'react-map-gl/maplibre'
import type { MapRef } from 'react-map-gl/maplibre'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { FeatureCollection, LineString } from 'geojson'
import { io, type Socket } from 'socket.io-client'
import MyMarker from './MyMarker'
import { Bus, MapPin, RefreshCw, Repeat } from 'lucide-react'
import { Arret } from '@/types/arret'
import { Bus as BusType } from '@/types/bus'
import { Ligne } from '@/types/ligne'
import { StatutBus } from '@/types/enum'

if (typeof window !== 'undefined' && maplibregl.getRTLTextPluginStatus() === 'unavailable') {
  maplibregl.setRTLTextPlugin(
    'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js',
    true
  )
}

// Arret enrichi avec ses lignes (inclus dans GET /api/bus/arrets)
interface ArretWithLignes extends Arret {
  lignes?: {
    id: number
    ordre: number
    heurePassage: string
    ligneId: number
    arretId: number
    ligne?: Ligne
  }[]
}

// Bus enrichi avec sa ligne (inclus dans GET /api/bus/buses)
interface BusWithLigne extends BusType {
  ligne?: Ligne
}

type RouteStop = {
  id: number
  nom: string
  latitude: number
  longitude: number
  heurePassage?: string
  ordre?: number
  /** Role de l'arret dans un itineraire : sans `kind`, marqueur numerote classique. */
  kind?: 'start' | 'end' | 'transfer' | 'via'
  /** Couleur du marqueur (couleur de la ligne) pour les arrets intermediaires. */
  color?: string
}

type RouteLeg = {
  stops: { latitude: number; longitude: number }[]
  color: string
  mode: 'BUS' | 'WALK'
}

interface MapViewProps {
  longitude?: number
  latitude?: number
  zoom?: number
  style?: string
  routeStops?: RouteStop[]
  routeColor?: string
  /** Trace multi-segments : une portion coloree par leg (bus) + pointilles pour la marche. */
  routeLegs?: RouteLeg[]
  /** N'afficher que les arrets (et bus) de cette ligne. */
  onlyLigneId?: number
  /** N'afficher que ce bus (prioritaire sur onlyLigneId pour les bus). */
  onlyBusId?: number
  /**
   * Mode "focus" : quand un trajet est fourni (routeStops), masque les arrets du reseau
   * et ne garde que les bus des lignes de `focusLigneIds`.
   */
  focusRoute?: boolean
  focusLigneIds?: number[]
  /** false = ne dessine aucun bus (defaut : true). */
  showBuses?: boolean
  /**
   * Espace chauffeur : fige le bus `onlyBusId` a cette position (celle partagee
   * par le chauffeur) au lieu de suivre la simulation. Usager et admin ne
   * passent pas cette prop : ils voient le bus bouger normalement.
   */
  fixedBusPosition?: { latitude: number; longitude: number }
}

const STATUS_COLOR: Record<StatutBus, string> = {
  EN_MARCHE: '#22c55e',
  ARRETE: '#f59e0b',
  EN_PANNE: '#ef4444',
}

const STATUS_LABEL: Record<StatutBus, string> = {
  EN_MARCHE: 'En marche',
  ARRETE: 'A l arret',
  EN_PANNE: 'En panne',
}

// Fallback colors si la ligne n'a pas de couleur
const FALLBACK_COLOR = '#6b7280'
const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving'

const MapView: React.FC<MapViewProps> = ({
  longitude = -5.0033,
  latitude = 34.0245,
  zoom = 13,
  style = 'https://tiles.openfreemap.org/styles/liberty',
  routeStops = [],
  routeColor = '#FB923C',
  routeLegs,
  onlyLigneId,
  onlyBusId,
  focusRoute = false,
  focusLigneIds,
  showBuses = true,
  fixedBusPosition,
}) => {
  const mapRef = useRef<MapRef | null>(null)
  const [arrets, setArrets] = useState<ArretWithLignes[]>([])
  const [buses, setBuses] = useState<BusWithLigne[]>([])
  const [loadingArrets, setLoadingArrets] = useState(true)
  const [loadingBuses, setLoadingBuses] = useState(true)
  const [selectedArret, setSelectedArret] = useState<ArretWithLignes | null>(null)
  const [selectedBus, setSelectedBus] = useState<BusWithLigne | null>(null)
  const [routeGeometry, setRouteGeometry] = useState<LineString | null>(null)
  const [legGeometries, setLegGeometries] = useState<{ geometry: LineString; color: string; mode: 'BUS' | 'WALK' }[]>([])
  const [loadingRoute, setLoadingRoute] = useState(false)
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)

  useEffect(() => {
    if (!navigator.geolocation) return

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setUserLocation({ lat: latitude, lng: longitude })
        mapRef.current?.flyTo({
          center: [longitude, latitude],
          zoom: 15,
          duration: 1000,
        })
      },
      (err) => console.warn('Géolocalisation refusée', err),
      { enableHighAccuracy: true }
    )
  }, [])
  // Fetch arrets depuis GET /api/bus/arrets (include lignes)
  const fetchArrets = useCallback(async () => {
    setLoadingArrets(true)
    try {
      const res = await fetch('/api/bus/arrets')
      const data = await res.json()
      setArrets(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Erreur chargement arrets', err)
      setArrets([])
    } finally {
      setLoadingArrets(false)
    }
  }, [])

  // Fetch buses depuis GET /api/bus/buses (include ligne)
  const fetchBuses = useCallback(async () => {
    setLoadingBuses(true)
    try {
      const res = await fetch('/api/bus/buses')
      const data = await res.json()
      setBuses((prev) => {
        const newData = Array.isArray(data) ? data : [];

        return newData.map((bus) => {
          const old = prev.find((b) => b.id === bus.id);

          return {
            ...bus,
            latitude: old ? bus.latitude : bus.latitude,
            longitude: old ? bus.longitude : bus.longitude,
          };
        });
      });
    } catch (err) {
      console.error('Erreur chargement buses', err)
      setBuses([])
    } finally {
      setLoadingBuses(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchArrets()
    fetchBuses()
  }, [fetchArrets, fetchBuses])

  // Positions des bus en temps reel via Socket.io : le serveur pousse les
  // mises a jour (voir server.ts) au lieu que le client interroge l'API
  // en boucle (ancien polling toutes les 1-3s).
  useEffect(() => {
    const socket: Socket = io({ path: '/socket.io' })

    socket.on('bus:update', (updatedBuses: BusWithLigne[]) => {
      setBuses((prev) => {
        const byId = new globalThis.Map<number, BusWithLigne>(prev.map((b) => [b.id, b] as [number, BusWithLigne]))
        updatedBuses.forEach((b) => byId.set(b.id, { ...byId.get(b.id), ...b }))
        return Array.from(byId.values())
      })
    })

    return () => {
      socket.disconnect()
    }
  }, [])
  useEffect(() => {
    // Le trace mono-ligne est ignore quand on fournit des legs multi-segments
    if (routeLegs && routeLegs.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRouteGeometry(null)
      return
    }

    const validStops = routeStops.filter((stop) => Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude))

    if (validStops.length < 2) {
      setRouteGeometry(null)
      setLoadingRoute(false)
      return
    }

    const controller = new AbortController()
    const fallbackGeometry: LineString = {
      type: 'LineString',
      coordinates: validStops.map((stop) => [stop.longitude, stop.latitude]),
    }
    setRouteGeometry(fallbackGeometry)

    async function loadOsrmRoute() {
      setLoadingRoute(true)
      try {
        const coordinates = validStops.map((stop) => `${stop.longitude},${stop.latitude}`).join(';')
        const params = new URLSearchParams({
          overview: 'full',
          geometries: 'geojson',
          steps: 'false',
        })
        const res = await fetch(`${OSRM_BASE_URL}/${coordinates}?${params.toString()}`, {
          signal: controller.signal,
        })
        const data = await res.json()
        const geometry = data?.routes?.[0]?.geometry

        if (geometry?.type === 'LineString' && Array.isArray(geometry.coordinates)) {
          setRouteGeometry(geometry)
        } else {
          setRouteGeometry(fallbackGeometry)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error('Erreur tracage OSRM', err)
          setRouteGeometry(fallbackGeometry)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRoute(false)
        }
      }
    }

    loadOsrmRoute()

    return () => controller.abort()
  }, [routeStops, routeLegs])

  // Trace multi-segments : une geometrie OSRM (bus) ou une droite (marche) par leg
  useEffect(() => {
    if (!routeLegs || routeLegs.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLegGeometries([])
      return
    }

    const controller = new AbortController()

    const straight = (leg: RouteLeg): LineString => ({
      type: 'LineString',
      coordinates: leg.stops.map((s) => [s.longitude, s.latitude]),
    })

    async function loadLegs() {
      const legs = routeLegs ?? []
      const results = await Promise.all(
        legs.map(async (leg) => {
          const pts = leg.stops.filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude))
          const fallback = straight({ ...leg, stops: pts })
          if (leg.mode === 'WALK' || pts.length < 2) {
            return { geometry: fallback, color: leg.color, mode: leg.mode }
          }
          try {
            const coords = pts.map((s) => `${s.longitude},${s.latitude}`).join(';')
            const res = await fetch(
              `${OSRM_BASE_URL}/${coords}?overview=full&geometries=geojson&steps=false`,
              { signal: controller.signal }
            )
            const data = await res.json()
            const geom = data?.routes?.[0]?.geometry
            return {
              geometry: geom?.type === 'LineString' && Array.isArray(geom.coordinates) ? (geom as LineString) : fallback,
              color: leg.color,
              mode: leg.mode,
            }
          } catch {
            return { geometry: fallback, color: leg.color, mode: leg.mode }
          }
        })
      )
      if (!controller.signal.aborted) setLegGeometries(results)
    }

    loadLegs()
    return () => controller.abort()
  }, [routeLegs])

  useEffect(() => {
    const validStops = routeStops.filter((stop) => Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude))

    if (!mapRef.current || validStops.length === 0) {
      return
    }

    if (validStops.length === 1) {
      mapRef.current.flyTo({
        center: [validStops[0].longitude, validStops[0].latitude],
        zoom: 15,
        duration: 700,
      })
      return
    }

    const longitudes = validStops.map((stop) => stop.longitude)
    const latitudes = validStops.map((stop) => stop.latitude)
    const bounds: [[number, number], [number, number]] = [
      [Math.min(...longitudes), Math.min(...latitudes)],
      [Math.max(...longitudes), Math.max(...latitudes)],
    ]

    mapRef.current.fitBounds(bounds, {
      padding: 70,
      duration: 700,
      maxZoom: 15,
    })
  }, [routeStops])

  const isLoading = loadingArrets || loadingBuses
  const routeStopIds = new Set(routeStops.map((stop) => stop.id))

  // Filtrage optionnel : n'afficher que la ligne / le bus demande
  // Mode focus : un trajet est affiche -> on ne montre que lui (voir props focusRoute / focusLigneIds)
  const focus = focusRoute && routeStops.length > 0
  const hasKinds = routeStops.some((s) => s.kind)

  const visibleArrets = useMemo(() => {
    if (focus) return [] // les marqueurs du trajet remplacent les arrets du reseau
    if (!onlyLigneId) return arrets
    return arrets.filter((a) => a.lignes?.some((la) => la.ligneId === onlyLigneId))
  }, [arrets, onlyLigneId, focus])

  const visibleBuses = useMemo(() => {
    if (!showBuses) return []
    if (focus) return buses.filter((b) => b.ligne?.id != null && (focusLigneIds ?? []).includes(b.ligne.id))
    if (onlyBusId) {
      const own = buses.filter((b) => b.id === onlyBusId)
      return fixedBusPosition ? own.map((b) => ({ ...b, ...fixedBusPosition })) : own
    }
    if (onlyLigneId) return buses.filter((b) => b.ligne?.id === onlyLigneId)
    return buses
  }, [buses, onlyBusId, onlyLigneId, showBuses, focus, focusLigneIds, fixedBusPosition])

  // Ordre de dessin : intermediaires < changements < depart/arrivee (les importants au-dessus)
  const orderedRouteStops = useMemo(() => {
    const weight = (k?: RouteStop['kind']) => (k === 'start' || k === 'end' ? 2 : k === 'transfer' ? 1 : 0)
    return routeStops
      .map((stop, index) => ({ stop, index }))
      .sort((a, b) => weight(a.stop.kind) - weight(b.stop.kind))
  }, [routeStops])

  // En mode "une seule ligne", cadrer la carte sur tous les arrets de la ligne
  useEffect(() => {
    if (!onlyLigneId || !mapRef.current || visibleArrets.length < 2) return
    const lngs = visibleArrets.map((a) => a.longitude)
    const lats = visibleArrets.map((a) => a.latitude)
    mapRef.current.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 60, duration: 700, maxZoom: 14 }
    )
  }, [onlyLigneId, visibleArrets])
  const routeGeoJson = useMemo<FeatureCollection<LineString> | null>(() => {
    if (!routeGeometry) {
      return null
    }

    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: routeGeometry,
        },
      ],
    }
  }, [routeGeometry])

  return (
    <div className="relative w-full h-full">

      {/* Indicateur de chargement */}
      {isLoading && (
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-white px-3 py-2 rounded-lg shadow text-sm text-gray-600">
          <RefreshCw size={14} className="animate-spin" />
          Chargement...
        </div>
      )}

      {/* Compteurs */}
      {!isLoading && (
        <div className="absolute top-3 left-3 z-10 flex md:gap-2">
          <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg shadow text-xs font-medium text-gray-700">
            <MapPin size={13} className="text-blue-500" />
            {focus ? `${routeStops.length} arrets sur le trajet` : `${visibleArrets.length} arrets`}
          </div>
          {showBuses && (
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg shadow text-xs font-medium text-gray-700">
              <Bus size={13} className="text-green-500" />
              {focus ? `${visibleBuses.length} bus sur vos lignes` : `${visibleBuses.length} bus`}
            </div>
          )}
          <button
            onClick={() => { fetchArrets(); fetchBuses() }}
            className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg shadow text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            <RefreshCw size={13} />
            Actualiser
          </button>
          {routeStops.length > 0 && !focus && (
            <div className="flex items-center gap-1.5 bg-orange-50 px-3 py-1.5 rounded-lg shadow text-xs font-medium text-orange-700">
              <MapPin size={13} />
              {loadingRoute ? 'Tracage...' : `${routeStops.length} arrets`}
            </div>
          )}
        </div>
      )}

      <Map
        ref={mapRef}
        initialViewState={{ latitude, longitude, zoom }}
        mapLib={maplibregl}
        style={{ width: '100%', height: '100%', minHeight: '400px' }}
        mapStyle={style}
        minZoom={7}
        pitch={30}
        attributionControl={false}
      >
        <NavigationControl position="top-right" />

        {routeGeoJson && (
          <Source id="selected-route" type="geojson" data={routeGeoJson}>
            <Layer
              id="selected-route-shadow"
              type="line"
              paint={{
                'line-color': '#111827',
                'line-width': 8,
                'line-opacity': 0.22,
              }}
              layout={{
                'line-cap': 'round',
                'line-join': 'round',
              }}
            />
            <Layer
              id="selected-route-line"
              type="line"
              paint={{
                'line-color': routeColor,
                'line-width': 5,
                'line-opacity': 0.95,
              }}
              layout={{
                'line-cap': 'round',
                'line-join': 'round',
              }}
            />
          </Source>
        )}

        {/* Trace multi-segments (itineraire bus + marche) */}
        {legGeometries.map((leg, i) => (
          <Source
            key={`leg-${i}`}
            id={`leg-${i}`}
            type="geojson"
            data={
              {
                type: 'FeatureCollection',
                features: [{ type: 'Feature', properties: {}, geometry: leg.geometry }],
              } as FeatureCollection<LineString>
            }
          >
            <Layer
              id={`leg-${i}-shadow`}
              type="line"
              paint={{ 'line-color': '#111827', 'line-width': 8, 'line-opacity': 0.18 }}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            />
            <Layer
              id={`leg-${i}-line`}
              type="line"
              paint={
                leg.mode === 'WALK'
                  ? { 'line-color': '#64748b', 'line-width': 4, 'line-opacity': 0.9, 'line-dasharray': [1.5, 1.5] }
                  : { 'line-color': leg.color, 'line-width': 5, 'line-opacity': 0.95 }
              }
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            />
          </Source>
        ))}

        {userLocation && (
          <MyMarker
            longitude={userLocation.lng}
            latitude={userLocation.lat}
            color="#3b82f6"
            onClick={() => { }}
          >
            <div className="relative flex items-center justify-center">
              {/* Pulse */}
              <div className="absolute w-10 h-10 rounded-full bg-blue-400 opacity-30 animate-ping" />
              {/* Dot */}
              <div className="w-5 h-5 rounded-full bg-blue-500 border-2 border-white shadow-lg z-10" />
            </div>
          </MyMarker>
        )}
        {/* Arrets du trajet selectionne */}
        {orderedRouteStops.map(({ stop, index }) => {
          const kind = stop.kind
          const select = () => {
            setSelectedBus(null)
            setSelectedArret({
              id: stop.id,
              nom: stop.nom,
              latitude: stop.latitude,
              longitude: stop.longitude,
            } as ArretWithLignes)
          }

          // Sans role d'itineraire : marqueur numerote classique (autres pages)
          if (!kind) {
            return (
              <MyMarker
                key={`route-stop-${stop.id}-${index}`}
                longitude={stop.longitude}
                latitude={stop.latitude}
                color={routeColor}
                onClick={select}
              >
                <div
                  className="w-9 h-9 flex items-center justify-center rounded-full border-2 border-white cursor-pointer hover:scale-125 transition-transform shadow-lg ring-4 ring-orange-200 text-white text-xs font-bold"
                  style={{ backgroundColor: routeColor }}
                  title={stop.nom}
                >
                  {index + 1}
                </div>
              </MyMarker>
            )
          }

          // Marqueurs lisibles d'un itineraire : A (depart) / B (arrivee) / changement / passage
          const isEnd = kind === 'start' || kind === 'end'
          const showName = isEnd || kind === 'transfer'
          return (
            <MyMarker
              key={`route-stop-${stop.id}-${index}`}
              longitude={stop.longitude}
              latitude={stop.latitude}
              color={routeColor}
              onClick={select}
              zIndex={isEnd ? 30 : kind === 'transfer' ? 25 : 5}
            >
              <div className="relative flex items-center justify-center cursor-pointer" title={stop.nom}>
                {isEnd && (
                  <div
                    className="w-9 h-9 flex items-center justify-center rounded-full border-2 border-white shadow-lg text-white text-sm font-black"
                    style={{ backgroundColor: kind === 'start' ? '#16a34a' : '#dc2626' }}
                  >
                    {kind === 'start' ? 'A' : 'B'}
                  </div>
                )}
                {kind === 'transfer' && (
                  <div className="w-7 h-7 flex items-center justify-center rounded-full bg-white border-[3px] border-orange-500 shadow-lg">
                    <Repeat size={13} className="text-orange-600" />
                  </div>
                )}
                {kind === 'via' && (
                  <div
                    className="w-3.5 h-3.5 rounded-full border-2 border-white shadow"
                    style={{ backgroundColor: stop.color ?? routeColor }}
                  />
                )}
                {showName && (
                  <span className="absolute top-full mt-1 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800 shadow ring-1 ring-slate-200">
                    {stop.nom}
                  </span>
                )}
              </div>
            </MyMarker>
          )
        })}

        {/* Arrets */}
        {visibleArrets.map((arret) => {
          const isRouteStop = routeStopIds.has(arret.id)
          if (isRouteStop && hasKinds) return null // deja dessine par le marqueur A/B/changement
          const color = isRouteStop ? '#FB923C' : arret.lignes?.[0]?.ligne?.couleur ?? FALLBACK_COLOR
          return (
            <MyMarker
              key={arret.id}
              longitude={arret?.longitude}
              latitude={arret?.latitude}
              color={color}
              onClick={() => {
                setSelectedBus(null)
                setSelectedArret(arret)
              }}
            >
              <div
                className={`${isRouteStop ? 'w-8 h-8 ring-4 ring-orange-200' : 'w-6 h-6'} flex items-center justify-center rounded-full border-2 border-white cursor-pointer hover:scale-125 transition-transform shadow`}
                style={{ backgroundColor: color }}
                title={arret.nom}
              >
                <MapPin size={isRouteStop ? 15 : 12} className="text-white" />
              </div>
            </MyMarker>
          )
        })}

        {/* Bus */}
        {visibleBuses.map((bus) => {
          const color = bus.ligne?.couleur ?? STATUS_COLOR[bus.statut] ?? FALLBACK_COLOR
          return (
            <MyMarker
              key={bus.id}
              longitude={bus.longitude}
              latitude={bus.latitude}
              color={color}
              zIndex={focus ? 15 : undefined}
              onClick={() => {
                setSelectedArret(null)
                setSelectedBus(bus)
              }}
            >
              <div
                className="relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:scale-110 transition-transform shadow-lg border-2 border-white"
                style={{ backgroundColor: color }}
              >
                <Bus size={20} className="text-white" />
                {focus && bus.ligne?.numero && (
                  <span
                    className="absolute -bottom-1.5 -right-1.5 min-w-5 rounded-full bg-white px-1 text-center text-[11px] font-black leading-5 shadow ring-1 ring-slate-300"
                    style={{ color }}
                  >
                    {bus.ligne.numero}
                  </span>
                )}
              </div>
            </MyMarker>
          )
        })}

        {/* Popup arret */}
        {selectedArret && (
          <Popup
            longitude={selectedArret.longitude}
            latitude={selectedArret.latitude}
            onClose={() => setSelectedArret(null)}
            closeButton={true}
          >
            <div className="p-3 min-w-40">
              <h3 className="font-bold text-gray-800 mb-1">{selectedArret.nom}</h3>
              {selectedArret.adresse && (
                <p className="text-xs text-gray-500 mb-2">{selectedArret.adresse}</p>
              )}
              {selectedArret.lignes && selectedArret.lignes.length > 0 && (
                <div className="flex gap-1 flex-wrap mb-2">
                  {selectedArret.lignes.map((la) => (
                    <span
                      key={la.id}
                      className="px-2 py-0.5 rounded text-white text-xs font-semibold"
                      style={{ backgroundColor: la.ligne?.couleur ?? FALLBACK_COLOR }}
                    >
                      {la.ligne?.numero ?? `L${la.ligneId}`}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs text-gray-400">
                {selectedArret.latitude.toFixed(5)}, {selectedArret.longitude.toFixed(5)}
              </p>
            </div>
          </Popup>
        )}

        {/* Popup bus */}
        {selectedBus && (
          <Popup
            longitude={selectedBus.longitude}
            latitude={selectedBus.latitude}
            onClose={() => setSelectedBus(null)}
            closeButton={true}
          >
            <div className="p-4 min-w-50">
              <h3 className="text-base font-bold text-gray-800 mb-2">{selectedBus.numero}</h3>
              <div className="space-y-1.5 text-sm text-gray-700">

                {/* Ligne */}
                {selectedBus.ligne && (
                  <p className="flex items-center gap-1">
                    <span className="font-semibold">Ligne :</span>
                    <span
                      className="ml-1 px-1.5 py-0.5 rounded text-white text-xs font-bold"
                      style={{ backgroundColor: selectedBus.ligne.couleur ?? FALLBACK_COLOR }}
                    >
                      {selectedBus.ligne.numero}
                    </span>
                    <span className="text-gray-500 text-xs">{selectedBus.ligne.nom}</span>
                  </p>
                )}

                {/* Statut */}
                <p className="flex items-center gap-1">
                  <span className="font-semibold">Statut :</span>
                  <span
                    className="ml-1 px-2 py-0.5 rounded text-white text-xs font-medium"
                    style={{ backgroundColor: STATUS_COLOR[selectedBus.statut] }}
                  >
                    {STATUS_LABEL[selectedBus.statut]}
                  </span>
                </p>

                {/* Position */}
                <p className="text-xs text-gray-400">
                  {selectedBus.latitude.toFixed(5)}, {selectedBus.longitude.toFixed(5)}
                </p>
              </div>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  )
}

export default MapView
