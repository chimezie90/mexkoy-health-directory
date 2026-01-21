"use client"

import { useEffect, useState } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"

interface NigeriaLocationSelectorProps {
  states: Array<{ id: string; name: string; code: string }>
  selectedStateId?: string
  selectedLgaId?: string
  onStateChange: (stateId: string) => void
  onLgaChange: (lgaId: string) => void
  disabled?: boolean
  required?: boolean
}

export function NigeriaLocationSelector({
  states,
  selectedStateId = "",
  selectedLgaId = "",
  onStateChange,
  onLgaChange,
  disabled = false,
  required = false,
}: NigeriaLocationSelectorProps) {
  const [lgas, setLgas] = useState<Array<{ id: string; name: string }>>([])
  const [loadingLgas, setLoadingLgas] = useState(false)

  useEffect(() => {
    if (selectedStateId) {
      setLoadingLgas(true)
      // Fetch LGAs for selected state
      fetch(`/api/locations/lgas?stateId=${selectedStateId}`)
        .then((res) => res.json())
        .then((data) => {
          setLgas(data.lgas || [])
        })
        .catch((err) => {
          console.error("Failed to fetch LGAs:", err)
          setLgas([])
        })
        .finally(() => {
          setLoadingLgas(false)
        })
    } else {
      setLgas([])
    }
  }, [selectedStateId])

  const handleStateChange = (value: string) => {
    onStateChange(value)
    onLgaChange("") // Reset LGA when state changes
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="state">
          State {required && <span className="text-destructive">*</span>}
        </Label>
        <Select
          value={selectedStateId}
          onValueChange={handleStateChange}
          disabled={disabled}
        >
          <SelectTrigger id="state">
            <SelectValue placeholder="Select state" />
          </SelectTrigger>
          <SelectContent>
            {states.map((state) => (
              <SelectItem key={state.id} value={state.id}>
                {state.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="lga">
          LGA {required && <span className="text-destructive">*</span>}
        </Label>
        <Select
          value={selectedLgaId}
          onValueChange={onLgaChange}
          disabled={disabled || !selectedStateId || loadingLgas}
        >
          <SelectTrigger id="lga">
            <SelectValue
              placeholder={
                loadingLgas
                  ? "Loading..."
                  : !selectedStateId
                  ? "Select state first"
                  : "Select LGA"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {lgas.map((lga) => (
              <SelectItem key={lga.id} value={lga.id}>
                {lga.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
