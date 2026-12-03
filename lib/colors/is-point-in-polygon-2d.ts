import type { Vector2D } from "../jscad-operations-types"

export function isPointInPolygon2d(
  point: Vector2D,
  polygon: { vertices2d: Vector2D[]; eps: number },
): boolean {
  const [px, py] = point
  const { vertices2d, eps } = polygon
  const count = vertices2d.length
  if (count < 3) return false
  let inside = false
  for (let i = 0, j = count - 1; i < count; j = i++) {
    const [xi, yi] = vertices2d[i]!
    const [xj, yj] = vertices2d[j]!
    const dx = xj - xi
    const dy = yj - yi
    const segLenSq = dx * dx + dy * dy
    const ratio =
      segLenSq > 0
        ? Math.max(0, Math.min(1, ((px - xi) * dx + (py - yi) * dy) / segLenSq))
        : 0
    if (Math.hypot(px - (xi + ratio * dx), py - (yi + ratio * dy)) <= eps) {
      return true
    }
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}
