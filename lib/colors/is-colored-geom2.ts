import type { ColoredGeom2 } from "./color-types"

export function isColoredGeom2(candidate: unknown): candidate is ColoredGeom2 {
  if (!candidate || typeof candidate !== "object") return false
  if (!("sides" in candidate) || !("transforms" in candidate)) return false
  if (!Array.isArray(candidate.sides)) return false
  const transforms = candidate.transforms
  return Boolean(
    transforms &&
      typeof transforms === "object" &&
      "length" in transforms &&
      transforms.length === 16,
  )
}
