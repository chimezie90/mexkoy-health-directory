"use client"

import { useEffect, useRef, useState } from "react"
import type { Map as LeafletMap, Marker } from "leaflet"
import { Skeleton } from "@/components/ui/skeleton"

interface HospitalMapProps {
  hospitals: Array<{
    id: string
    name: string
    latitude: number | null
    longitude: number | null
    type: string
  }>
  center?: [number, number]
  zoom?: number
}

export function HospitalMap({
  hospitals,
  center = [9.082, 8.6753], // Nigeria center
  zoom = 6,
}: HospitalMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstance = useRef<LeafletMap | null>(null)
  const markersRef = useRef<Marker[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return

    // Dynamically import Leaflet
    const initMap = async () => {
      const L = (await import("leaflet")).default
      // @ts-expect-error - CSS import for Leaflet styles
      await import("leaflet/dist/leaflet.css")

      // Fix for default marker icons in webpack/next.js
      // @ts-expect-error - Leaflet types issue
      delete L.Icon.Default.prototype._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
        iconUrl:
          "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
        shadowUrl:
          "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      })

      if (!mapRef.current) return

      const map = L.map(mapRef.current).setView(center, zoom)

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)

      mapInstance.current = map

      // Add markers for hospitals with coordinates
      hospitals.forEach((hospital) => {
        if (hospital.latitude && hospital.longitude) {
          const marker = L.marker([hospital.latitude, hospital.longitude])
            .addTo(map)
            .bindPopup(
              `<strong>${hospital.name}</strong><br/>${formatHospitalType(hospital.type)}`
            )
          markersRef.current.push(marker)
        }
      })

      // Fit bounds if we have markers
      const validHospitals = hospitals.filter(
        (h) => h.latitude && h.longitude
      )
      if (validHospitals.length > 1) {
        const bounds = L.latLngBounds(
          validHospitals.map((h) => [h.latitude!, h.longitude!])
        )
        map.fitBounds(bounds, { padding: [50, 50] })
      } else if (validHospitals.length === 1) {
        map.setView(
          [validHospitals[0].latitude!, validHospitals[0].longitude!],
          15
        )
      }

      setIsLoading(false)
    }

    initMap()

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
      markersRef.current = []
    }
  }, [hospitals, center, zoom])

  if (isLoading) {
    return <Skeleton className="w-full h-full min-h-[300px]" />
  }

  return <div ref={mapRef} className="w-full h-full min-h-[300px]" />
}

function formatHospitalType(type: string): string {
  const types: Record<string, string> = {
    TEACHING_HOSPITAL: "Teaching Hospital",
    FEDERAL_MEDICAL_CENTRE: "Federal Medical Centre",
    GENERAL_HOSPITAL: "General Hospital",
    SPECIALIST_HOSPITAL: "Specialist Hospital",
    MILITARY_HOSPITAL: "Military Hospital",
    DISTRICT_HOSPITAL: "District Hospital",
    PRIVATE_HOSPITAL: "Private Hospital",
  }
  return types[type] || type.replace(/_/g, " ")
}
