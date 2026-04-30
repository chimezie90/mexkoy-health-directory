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
import { Search, X } from "lucide-react"

interface HospitalFiltersProps {
  types: Array<{ type: string; _count: number }>
  states: Array<{ id: string; name: string; code: string }>
  currentFilters: {
    q?: string
    type?: string
    state?: string
  }
}

const HOSPITAL_TYPE_LABELS: Record<string, string> = {
  TEACHING_HOSPITAL: "Teaching Hospital",
  FEDERAL_MEDICAL_CENTRE: "Federal Medical Centre",
  GENERAL_HOSPITAL: "General Hospital",
  SPECIALIST_HOSPITAL: "Specialist Hospital",
  MILITARY_HOSPITAL: "Military Hospital",
  DISTRICT_HOSPITAL: "District Hospital",
  PRIVATE_HOSPITAL: "Private Hospital",
}

export function HospitalFilters({
  types,
  states,
  currentFilters,
}: HospitalFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [query, setQuery] = useState(currentFilters.q || "")
  const [type, setType] = useState(currentFilters.type || "all")
  const [state, setState] = useState(currentFilters.state || "all")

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
      type: type === "all" ? undefined : type,
      state: state === "all" ? undefined : state,
    })

    router.push(`/hospitals?${queryString}`)
  }

  const clearFilters = () => {
    setQuery("")
    setType("all")
    setState("all")
    router.push("/hospitals")
  }

  const hasActiveFilters =
    query || (type && type !== "all") || (state && state !== "all")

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
            placeholder="Hospital name, location..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilters()}
            className="pl-9"
          />
        </div>
      </div>

      {/* Hospital Type */}
      <div className="space-y-2">
        <Label>Hospital Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger>
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {types.map((t) => (
              <SelectItem key={t.type} value={t.type}>
                {HOSPITAL_TYPE_LABELS[t.type] || t.type} ({t._count})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* State */}
      <div className="space-y-2">
        <Label>State</Label>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger>
            <SelectValue placeholder="All states" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All states</SelectItem>
            {states.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button onClick={applyFilters} className="w-full">
        Apply Filters
      </Button>
    </div>
  )
}
