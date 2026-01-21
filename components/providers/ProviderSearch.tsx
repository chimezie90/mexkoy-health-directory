"use client"

import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useState, useTransition } from "react"

interface ProviderSearchProps {
  states: Array<{ id: string; name: string }>
  specialties: Array<{ id: string; name: string; slug: string }>
  initialQuery?: string
  initialStateId?: string
  initialSpecialtyId?: string
}

export function ProviderSearch({
  states,
  specialties,
  initialQuery = "",
  initialStateId = "",
  initialSpecialtyId = "",
}: ProviderSearchProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [query, setQuery] = useState(initialQuery)
  const [stateId, setStateId] = useState(initialStateId)
  const [specialtyId, setSpecialtyId] = useState(initialSpecialtyId)

  const handleSearch = () => {
    const params = new URLSearchParams()
    if (query) params.set("q", query)
    if (stateId) params.set("state", stateId)
    if (specialtyId) params.set("specialty", specialtyId)

    startTransition(() => {
      router.push(`/providers?${params.toString()}`)
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  return (
    <div className="bg-card border rounded-lg p-4 md:p-6 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Search Query */}
        <div className="md:col-span-1">
          <label className="text-sm font-medium mb-2 block">
            Search by Name
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Doctor name..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="pl-9"
            />
          </div>
        </div>

        {/* Specialty */}
        <div>
          <label className="text-sm font-medium mb-2 block">Specialty</label>
          <Select value={specialtyId} onValueChange={setSpecialtyId}>
            <SelectTrigger>
              <SelectValue placeholder="All Specialties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Specialties</SelectItem>
              {specialties.map((specialty) => (
                <SelectItem key={specialty.id} value={specialty.id}>
                  {specialty.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* State */}
        <div>
          <label className="text-sm font-medium mb-2 block">State</label>
          <Select value={stateId} onValueChange={setStateId}>
            <SelectTrigger>
              <SelectValue placeholder="All States" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All States</SelectItem>
              {states.map((state) => (
                <SelectItem key={state.id} value={state.id}>
                  {state.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Search Button */}
        <div className="flex items-end">
          <Button
            onClick={handleSearch}
            className="w-full"
            disabled={isPending}
          >
            {isPending ? "Searching..." : "Search"}
          </Button>
        </div>
      </div>
    </div>
  )
}
