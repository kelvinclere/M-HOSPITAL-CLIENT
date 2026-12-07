"use client"

import { useState } from "react"
import { Star } from "lucide-react"

import { cn } from "@/src/lib/utils"

/** Accessible 1–5 star picker, built as a radio group. */
function StarRating({
  value,
  onChange,
  disabled,
  className,
}: {
  value: number | null
  onChange: (value: number) => void
  disabled?: boolean
  className?: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const shown = hover ?? value ?? 0

  return (
    <div role="radiogroup" aria-label="Rating" className={cn("flex items-center gap-1", className)} onMouseLeave={() => setHover(null)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          disabled={disabled}
          onMouseEnter={() => setHover(star)}
          onClick={() => onChange(star)}
          className="rounded-sm p-0.5 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <Star className={cn("size-8", star <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
        </button>
      ))}
    </div>
  )
}

export { StarRating }
