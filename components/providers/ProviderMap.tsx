"use client"

import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix Leaflet default marker icon issue in Next.js
const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

L.Marker.prototype.options.icon = defaultIcon

interface Provider {
  id: string
  practiceName: string | null
  address: string
  latitude: number | null
  longitude: number | null
  consultationFee: number
  averageRating: number
  isVerified: boolean
  user: {
    name: string
  }
  specialty: {
    name: string
  }
}

interface ProviderMapProps {
  providers: Provider[]
  onProviderClick?: (providerId: string) => void
}

export function ProviderMap({ providers, onProviderClick }: ProviderMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (!isClient || !mapRef.current || mapInstanceRef.current) return

    // Initialize map centered on Nigeria
    const map = L.map(mapRef.current).setView([9.0820, 8.6753], 6)

    // Add OpenStreetMap tiles (completely free)
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map)

    mapInstanceRef.current = map

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [isClient])

  useEffect(() => {
    if (!mapInstanceRef.current || !isClient) return

    const map = mapInstanceRef.current

    // Clear existing markers
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        map.removeLayer(layer)
      }
    })

    // Add markers for providers with valid coordinates
    const validProviders = providers.filter(
      (p) => p.latitude && p.longitude
    )

    const bounds: L.LatLngBoundsLiteral = []

    validProviders.forEach((provider) => {
      if (!provider.latitude || !provider.longitude) return

      const position: L.LatLngTuple = [provider.latitude, provider.longitude]
      bounds.push(position)

      const marker = L.marker(position).addTo(map)

      // Format fee in Naira
      const formattedFee = new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
      }).format(provider.consultationFee)

      // Create popup content
      const popupContent = `
        <div style="min-width: 200px; font-family: system-ui, sans-serif;">
          <h3 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 600;">
            ${provider.user.name}
            ${provider.isVerified ? '<span style="color: #22c55e;">✓</span>' : ""}
          </h3>
          <p style="margin: 0 0 4px 0; font-size: 12px; color: #6b7280;">
            ${provider.specialty.name}
          </p>
          ${provider.practiceName ? `<p style="margin: 0 0 4px 0; font-size: 12px; color: #374151;">${provider.practiceName}</p>` : ""}
          <p style="margin: 0 0 8px 0; font-size: 11px; color: #9ca3af;">
            ${provider.address}
          </p>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px;">
              ⭐ ${provider.averageRating.toFixed(1)}
            </span>
            <span style="font-size: 12px; font-weight: 500; color: #059669;">
              ${formattedFee}
            </span>
          </div>
          <button
            onclick="window.dispatchEvent(new CustomEvent('provider-click', {detail: '${provider.id}'}))"
            style="
              margin-top: 8px;
              width: 100%;
              padding: 6px 12px;
              background: #008751;
              color: white;
              border: none;
              border-radius: 4px;
              font-size: 12px;
              cursor: pointer;
            "
          >
            View Profile
          </button>
        </div>
      `

      marker.bindPopup(popupContent)
    })

    // Fit bounds if we have markers
    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 })
    }
  }, [providers, isClient])

  // Listen for provider click events from popup
  useEffect(() => {
    const handleProviderClick = (e: CustomEvent<string>) => {
      if (onProviderClick) {
        onProviderClick(e.detail)
      }
    }

    window.addEventListener("provider-click", handleProviderClick as EventListener)
    return () => {
      window.removeEventListener("provider-click", handleProviderClick as EventListener)
    }
  }, [onProviderClick])

  if (!isClient) {
    return (
      <div className="h-[500px] bg-muted rounded-lg flex items-center justify-center">
        <p className="text-muted-foreground">Loading map...</p>
      </div>
    )
  }

  return (
    <div className="relative">
      <div
        ref={mapRef}
        className="h-[500px] rounded-lg border shadow-sm z-0"
        style={{ background: "#e5e7eb" }}
      />
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md">
        <p className="text-xs text-muted-foreground">
          📍 {providers.filter((p) => p.latitude && p.longitude).length} providers shown
        </p>
      </div>
    </div>
  )
}
