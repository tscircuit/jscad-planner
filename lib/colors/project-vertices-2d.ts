import type { Vector2D, Vector3D } from "../jscad-operations-types"
import type { DominantAxis } from "./color-types"

export function projectVertices2d(
  vertices: Vector3D[],
  axis: DominantAxis,
): Vector2D[] {
  if (axis === 0) return vertices.map(([, y, z]) => [y, z])
  if (axis === 1) return vertices.map(([x, , z]) => [z, x])
  return vertices.map(([x, y]) => [x, y])
}
