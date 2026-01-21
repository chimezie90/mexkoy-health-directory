"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Flag } from "lucide-react"
import Link from "next/link"

interface SuggestUpdateButtonProps {
  providerId: string
}

const UPDATE_FIELDS = [
  { value: "phoneNumber", label: "Phone Number" },
  { value: "address", label: "Address" },
  { value: "consultationFee", label: "Consultation Fee" },
  { value: "isAvailable", label: "Availability Status" },
  { value: "operatingHours", label: "Operating Hours" },
  { value: "other", label: "Other Information" },
]

export function SuggestUpdateButton({ providerId }: SuggestUpdateButtonProps) {
  const { data: session } = useSession()
  const [open, setOpen] = useState(false)
  const [field, setField] = useState("")
  const [suggestedValue, setSuggestedValue] = useState("")
  const [reason, setReason] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!field || !suggestedValue) {
      setError("Please fill in all required fields")
      return
    }

    setIsSubmitting(true)

    try {
      const res = await fetch("/api/listing-updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerId,
          field,
          newValue: suggestedValue,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit update")
      }

      setSuccess(true)

      // Reset after showing success
      setTimeout(() => {
        setOpen(false)
        setField("")
        setSuggestedValue("")
        setReason("")
        setSuccess(false)
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Flag className="h-4 w-4 mr-2" />
          Suggest Update
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Suggest a Listing Update</DialogTitle>
          <DialogDescription>
            Help keep this listing accurate. Your suggestion will be reviewed by
            the community.
          </DialogDescription>
        </DialogHeader>

        {!session?.user ? (
          <div className="text-center py-6">
            <p className="text-muted-foreground mb-4">
              Please sign in to suggest updates
            </p>
            <Button asChild>
              <Link href="/auth/signin">Sign In</Link>
            </Button>
          </div>
        ) : success ? (
          <div className="text-center py-6">
            <p className="text-green-600 font-medium">
              Thank you! Your suggestion has been submitted.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              It will be reviewed by the community.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>What needs to be updated? *</Label>
              <Select value={field} onValueChange={setField}>
                <SelectTrigger>
                  <SelectValue placeholder="Select field" />
                </SelectTrigger>
                <SelectContent>
                  {UPDATE_FIELDS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="suggested-value">Suggested Value *</Label>
              <Input
                id="suggested-value"
                placeholder="Enter the correct information"
                value={suggestedValue}
                onChange={(e) => setSuggestedValue(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason (optional)</Label>
              <Textarea
                id="reason"
                placeholder="How do you know this information is correct?"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Suggestion"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
