import type { Vector2D } from "../jscad-operations-types"

export function isConvexPolygon2d(points: Vector2D[]): boolean {
  const count = points.length
  if (count < 3) return false
  if (count === 3) return true
  let hasPos = false
  let hasNeg = false
  for (let i = 0; i < count; i++) {
    const a = points[i]!
    const b = points[(i + 1) % count]!
    const c = points[(i + 2) % count]!
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
    if (cross > 1e-12) hasPos = true
    if (cross < -1e-12) hasNeg = true
    if (hasPos && hasNeg) return false
  }
  return true
}
