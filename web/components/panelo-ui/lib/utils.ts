import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The site's own type sizes (app/globals.css). Without this list tailwind-merge reads `text-small` as a colour and
// drops it whenever a real colour class follows, so captions and small print came out at body size.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["figure", "display", "h2", "h3", "h4", "stat", "lede", "body", "small", "caption", "label"] }] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
