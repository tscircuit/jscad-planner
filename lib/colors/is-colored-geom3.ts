import type { ColoredGeom3 } from "./color-types"

export function isColoredGeom3(candidate: unknown): candidate is ColoredGeom3 {
  if (!candidate || typeof candidate !== "object") return false
  if (!("polygons" in candidate) || !("transforms" in candidate)) return false
  if (!Array.isArray(candidate.polygons)) return false
  const transforms = candidate.transforms
  return Boolean(
    transforms &&
      typeof transforms === "object" &&
      "length" in transforms &&
      transforms.length === 16,
  )
}
