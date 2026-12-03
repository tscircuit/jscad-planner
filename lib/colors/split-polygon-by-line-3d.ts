import type { Vector2D, Vector3D } from "../jscad-operations-types"
import type { DominantAxis } from "./color-types"
import { projectVertices2d } from "./project-vertices-2d"

export function splitPolygonByLine3d(
  vertices: Vector3D[],
  line: {
    origin: Vector2D
    end: Vector2D
    axis: DominantAxis
    eps: number
  },
): Vector3D[][] {
  const dx = line.end[0] - line.origin[0]
  const dy = line.end[1] - line.origin[1]
  const len = Math.hypot(dx, dy)
  if (len <= 0) return [vertices]
  if (len <= line.eps) return [vertices]
  const ux = dx / len
  const uy = dy / len
  const projected = projectVertices2d(vertices, line.axis)
  const dists = projected.map(
    ([px, py]) => ux * (py - line.origin[1]) - uy * (px - line.origin[0]),
  )
  const hasPos = dists.some((d) => d > line.eps)
  const hasNeg = dists.some((d) => d < -line.eps)
  if (!hasPos || !hasNeg) return [vertices]

  const posSide: Vector3D[] = []
  const negSide: Vector3D[] = []
  const count = vertices.length
  for (let i = 0; i < count; i++) {
    const nextIdx = (i + 1) % count
    const currVert = vertices[i]!
    const nextVert = vertices[nextIdx]!
    const distCurr = dists[i]!
    const distNext = dists[nextIdx]!
    if (distCurr >= -line.eps) posSide.push(currVert)
    if (distCurr <= line.eps) negSide.push(currVert)
    const distDiff = distCurr - distNext
    if (
      distDiff !== 0 &&
      ((distCurr > line.eps && distNext < -line.eps) ||
        (distCurr < -line.eps && distNext > line.eps))
    ) {
      const ratio = distCurr / distDiff
      const hit: Vector3D = [
        currVert[0] + ratio * (nextVert[0] - currVert[0]),
        currVert[1] + ratio * (nextVert[1] - currVert[1]),
        currVert[2] + ratio * (nextVert[2] - currVert[2]),
      ]
      posSide.push(hit)
      negSide.push(hit)
    }
  }

  const pieces: Vector3D[][] = []
  for (const rawSide of [posSide, negSide]) {
    const filtered: Vector3D[] = []
    for (let i = 0; i < rawSide.length; i++) {
      const curr = rawSide[i]!
      const prev = rawSide[(i + rawSide.length - 1) % rawSide.length]!
      if (
        Math.hypot(curr[0] - prev[0], curr[1] - prev[1], curr[2] - prev[2]) >
        line.eps * 0.1
      ) {
        filtered.push(curr)
      }
    }
    if (filtered.length >= 3) pieces.push(filtered)
  }
  return pieces.length === 2 ? pieces : [vertices]
}
