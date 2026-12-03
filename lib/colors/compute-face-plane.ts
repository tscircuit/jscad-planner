import type { Vector3D } from "../jscad-operations-types"
import type { FacePlane } from "./color-types"

export function computeFacePlane(vertices: Vector3D[]): FacePlane | null {
  const vertexCount = vertices.length
  if (vertexCount === 0) return null
  if (vertexCount < 3) return null
  let nx = 0
  let ny = 0
  let nz = 0
  for (let i = 0; i < vertexCount; i++) {
    const current = vertices[i]!
    const next = vertices[(i + 1) % vertexCount]!
    nx += (current[1] - next[1]) * (current[2] + next[2])
    ny += (current[2] - next[2]) * (current[0] + next[0])
    nz += (current[0] - next[0]) * (current[1] + next[1])
  }
  const length = Math.hypot(nx, ny, nz)
  if (length <= 0) return null
  if (length <= 1e-18) return null
  const unitX = nx / length
  const unitY = ny / length
  const unitZ = nz / length
  let sumOffset = 0
  for (const [x, y, z] of vertices) {
    sumOffset += unitX * x + unitY * y + unitZ * z
  }
  return [unitX, unitY, unitZ, sumOffset / vertexCount]
}
