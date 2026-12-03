import { mat4, vec3 } from "gl-matrix"
import type { Vector3D } from "../jscad-operations-types"
import { IDENTITY_TRANSFORM_MATRIX } from "./color-types"
import { isIdentityTransform } from "./is-identity-transform"

export function transformPolygonVertices(
  vertices: Vector3D[],
  matrix: ArrayLike<number>,
): Vector3D[] {
  if (isIdentityTransform(matrix)) {
    return vertices.map(([x, y, z]) => [x, y, z])
  }
  const glMatrix = mat4.clone(IDENTITY_TRANSFORM_MATRIX)
  for (let i = 0; i < 16; i++) {
    glMatrix[i] = matrix[i] ?? IDENTITY_TRANSFORM_MATRIX[i]!
  }
  const transformed = vertices.map((vertex): Vector3D => {
    const out = vec3.create()
    vec3.transformMat4(out, vertex, glMatrix)
    return [out[0], out[1], out[2]]
  })
  if (mat4.determinant(glMatrix) < 0) {
    transformed.reverse()
  }
  return transformed
}
