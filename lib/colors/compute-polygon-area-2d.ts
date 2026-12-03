import type { Vector2D } from "../jscad-operations-types"

export function computePolygonArea2d(points: Vector2D[]): number {
  if (points.length < 3) return 0
  let twiceArea = 0
  for (let i = 0; i < points.length; i++) {
    const current = points[i]!
    const next = points[(i + 1) % points.length]!
    twiceArea += current[0] * next[1] - next[0] * current[1]
  }
  return twiceArea * 0.5
}
