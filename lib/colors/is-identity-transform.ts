import { IDENTITY_TRANSFORM_MATRIX } from "./color-types"

export function isIdentityTransform(matrix: ArrayLike<number>): boolean {
  if (matrix.length !== 16) return true
  for (let i = 0; i < 16; i++) {
    if (Math.abs((matrix[i] ?? 0) - IDENTITY_TRANSFORM_MATRIX[i]!) > 1e-12) {
      return false
    }
  }
  return true
}
