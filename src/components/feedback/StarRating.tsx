"use client";

import { useState } from "react";
import { Star } from "@phosphor-icons/react";

export const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Read-only stars, e.g. 4 of 5 filled. */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const filled = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} weight={n <= filled ? "fill" : "regular"} className={n <= filled ? "text-[#ff8a1f]" : "text-line-strong"} />
      ))}
    </span>
  );
}

/** Pick 1 to 5 stars; hovering previews the choice and its word ("Good", "Excellent"…). */
export default function StarPicker({ value, onChange, size = 34 }: { value: number; onChange: (rating: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-1 flex-wrap" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}: ${RATING_WORDS[n]}`}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onBlur={() => setHover(0)}
          onClick={() => onChange(n)}
          className="p-0.5 bg-transparent border-none cursor-pointer transition-transform duration-150 hover:scale-110 focus-visible:scale-110"
        >
          <Star size={size} weight={n <= shown ? "fill" : "regular"} className={n <= shown ? "text-[#ff8a1f]" : "text-line-strong"} />
        </button>
      ))}
      <span className="ml-2 text-sm font-semibold text-ink-strong min-w-[6rem]" aria-live="polite">
        {shown ? RATING_WORDS[shown] : <span className="font-normal text-ink-muted">Tap a star</span>}
      </span>
    </div>
  );
}
