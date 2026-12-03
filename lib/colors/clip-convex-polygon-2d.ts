import type { Vector2D } from "../jscad-operations-types"

export function clipConvexPolygon2d(
  subject: Vector2D[],
  clip: { vertices2d: Vector2D[]; sign: number; eps: number },
): Vector2D[] {
  const { vertices2d, sign, eps } = clip
  let current = subject
  for (let i = 0; i < vertices2d.length && current.length >= 3; i++) {
    const edgeStart = vertices2d[i]!
    const edgeEnd = vertices2d[(i + 1) % vertices2d.length]!
    const ex = edgeEnd[0] - edgeStart[0]
    const ey = edgeEnd[1] - edgeStart[1]
    const edgeLen = Math.hypot(ex, ey)
    if (edgeLen <= 0) continue
    if (edgeLen <= 1e-18) continue
    const ux = ex / edgeLen
    const uy = ey / edgeLen
    const nextList: Vector2D[] = []
    for (let j = 0; j < current.length; j++) {
      const ptA = current[j]!
      const ptB = current[(j + 1) % current.length]!
      const distA =
        sign * (ux * (ptA[1] - edgeStart[1]) - uy * (ptA[0] - edgeStart[0]))
      const distB =
        sign * (ux * (ptB[1] - edgeStart[1]) - uy * (ptB[0] - edgeStart[0]))
      const insideA = distA >= -eps
      const insideB = distB >= -eps
      if (insideA) {
        nextList.push(ptA)
      }
      const distDelta = distA - distB
      if (
        insideA !== insideB &&
        distDelta !== 0 &&
        Math.abs(distDelta) > 1e-18
      ) {
        const ratio = distA / distDelta
        nextList.push([
          ptA[0] + ratio * (ptB[0] - ptA[0]),
          ptA[1] + ratio * (ptB[1] - ptA[1]),
        ])
      }
    }
    current = nextList
  }
  return current
}
