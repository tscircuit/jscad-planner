import type { RgbaColor } from "./color-types"

export function normalizeRgbaColor(
  rawColor?: readonly number[] | null,
): RgbaColor | null {
  if (!Array.isArray(rawColor) || rawColor.length < 3) return null
  const r = rawColor[0]
  const g = rawColor[1]
  const b = rawColor[2]
  const a = rawColor.length >= 4 ? rawColor[3] : 1
  if (
    typeof r !== "number" ||
    typeof g !== "number" ||
    typeof b !== "number" ||
    typeof a !== "number"
  ) {
    return null
  }
  return [r, g, b, a]
}
