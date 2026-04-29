"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { NigeriaLocationSelector } from "@/components/location/NigeriaLocationSelector"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, X } from "lucide-react"

interface ProviderSearchFiltersProps {
  specialties: Array<{ id: string; name: string; slug: string }>
  states: Array<{ id: string; name: string; code: string }>
  currentFilters: {
    q?: string
    specialty?: string
    state?: string
    lga?: string
    type?: string
    minRating?: string
    verified?: string
  }
}

export function ProviderSearchFilters({
  specialties,
  states,
  currentFilters,
}: ProviderSearchFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [query, setQuery] = useState(currentFilters.q || "")
  const [specialty, setSpecialty] = useState(currentFilters.specialty || "all")
  const [state, setState] = useState(currentFilters.state || "")
  const [lga, setLga] = useState(currentFilters.lga || "")
  const [practiceType, setPracticeType] = useState(currentFilters.type || "all")
  const [minRating, setMinRating] = useState(currentFilters.minRating || "all")
  const [verifiedOnly, setVerifiedOnly] = useState(
    currentFilters.verified === "true"
  )

  const createQueryString = useCallback(
    (params: Record<string, string | undefined>) => {
      const current = new URLSearchParams(searchParams.toString())

      Object.entries(params).forEach(([key, value]) => {
        if (value) {
          current.set(key, value)
        } else {
          current.delete(key)
        }
      })

      // Reset to page 1 when filters change
      current.delete("page")

      return current.toString()
    },
    [searchParams]
  )

  const applyFilters = () => {
    const queryString = createQueryString({
      q: query || undefined,
      specialty: specialty === "all" ? undefined : specialty,
      state: state || undefined,
      lga: lga || undefined,
      type: practiceType === "all" ? undefined : practiceType,
      minRating: minRating === "all" ? undefined : minRating,
      verified: verifiedOnly ? "true" : undefined,
    })

    router.push(`/providers?${queryString}`)
  }

  const clearFilters = () => {
    setQuery("")
    setSpecialty("all")
    setState("")
    setLga("")
    setPracticeType("all")
    setMinRating("all")
    setVerifiedOnly(false)
    router.push("/providers")
  }

  const hasActiveFilters =
    query ||
    (specialty && specialty !== "all") ||
    state ||
    lga ||
    (practiceType && practiceType !== "all") ||
    (minRating && minRating !== "all") ||
    verifiedOnly

  return (
    <div className="space-y-6 p-4 border rounded-lg bg-card">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Filters</h2>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="h-8 px-2 text-muted-foreground"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Search Query */}
      <div className="space-y-2">
        <Label htmlFor="search">Search</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="search"
            placeholder="Doctor name, hospital..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Specialty */}
      <div className="space-y-2">
        <Label>Specialty</Label>
        <Select value={specialty} onValueChange={setSpecialty}>
          <SelectTrigger>
            <SelectValue placeholder="All specialties" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All specialties</SelectItem>
            {specialties.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Location */}
      <div className="space-y-2">
        <Label>Location</Label>
        <NigeriaLocationSelector
          states={states}
          selectedStateId={state}
          selectedLgaId={lga}
          onStateChange={setState}
          onLgaChange={setLga}
        />
      </div>

      {/* Practice Type */}
      <div className="space-y-2">
        <Label>Practice Type</Label>
        <Select value={practiceType} onValueChange={setPracticeType}>
          <SelectTrigger>
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="INDIVIDUAL">Individual Practice</SelectItem>
            <SelectItem value="CLINIC">Clinic</SelectItem>
            <SelectItem value="HOSPITAL">Hospital</SelectItem>
            <SelectItem value="DIAGNOSTIC_CENTER">Diagnostic Center</SelectItem>
            <SelectItem value="PHARMACY">Pharmacy</SelectItem>
            <SelectItem value="TELEHEALTH">Telehealth</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Minimum Rating */}
      <div className="space-y-2">
        <Label>Minimum Rating</Label>
        <Select value={minRating} onValueChange={setMinRating}>
          <SelectTrigger>
            <SelectValue placeholder="Any rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any rating</SelectItem>
            <SelectItem value="4.5">4.5+ stars</SelectItem>
            <SelectItem value="4">4+ stars</SelectItem>
            <SelectItem value="3.5">3.5+ stars</SelectItem>
            <SelectItem value="3">3+ stars</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Verified Only */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="verified"
          checked={verifiedOnly}
          onCheckedChange={(checked) => setVerifiedOnly(checked === true)}
        />
        <Label htmlFor="verified" className="text-sm cursor-pointer">
          Verified providers only
        </Label>
      </div>

      <Button onClick={applyFilters} className="w-full">
        Apply Filters
      </Button>
    </div>
  )
}
