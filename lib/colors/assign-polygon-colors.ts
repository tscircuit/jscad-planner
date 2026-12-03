import type { Vector2D, Vector3D } from "../jscad-operations-types"
import { clipConvexPolygon2d } from "./clip-convex-polygon-2d"
import type { ColoredPolygon3, DominantAxis, OperandFace } from "./color-types"
import { computeFaceBounds } from "./compute-face-bounds"
import { computeFacePlane } from "./compute-face-plane"
import { computePolygonArea2d } from "./compute-polygon-area-2d"
import { isPointInPolygon2d } from "./is-point-in-polygon-2d"
import { projectVertices2d } from "./project-vertices-2d"
import { splitPolygonByLine3d } from "./split-polygon-by-line-3d"

export function assignPolygonColors(
  polygons: ColoredPolygon3[],
  sourceFaces: OperandFace[],
): ColoredPolygon3[] {
  let maxCoord = 1e-12
  for (const poly of polygons) {
    for (const [x, y, z] of poly.vertices) {
      maxCoord = Math.max(maxCoord, Math.abs(x), Math.abs(y), Math.abs(z))
    }
  }
  for (const face of sourceFaces) {
    maxCoord = Math.max(
      maxCoord,
      Math.abs(face.bounds.minX),
      Math.abs(face.bounds.maxX),
      Math.abs(face.bounds.minY),
      Math.abs(face.bounds.maxY),
      Math.abs(face.bounds.minZ),
      Math.abs(face.bounds.maxZ),
    )
  }
  const coordEps = maxCoord * 1e-6
  const planeEps = maxCoord * 1e-6
  const areaEps = coordEps * coordEps

  const output: ColoredPolygon3[] = []
  for (const poly of polygons) {
    const plane = computeFacePlane(poly.vertices)
    if (!plane) {
      output.push({ vertices: poly.vertices })
      continue
    }
    const absX = Math.abs(plane[0])
    const absY = Math.abs(plane[1])
    const absZ = Math.abs(plane[2])
    const axis: DominantAxis =
      absX >= absY && absX >= absZ ? 0 : absY >= absZ ? 1 : 2
    const bounds = computeFaceBounds(poly.vertices)
    const poly2d = projectVertices2d(poly.vertices, axis)
    const polyArea = Math.abs(computePolygonArea2d(poly2d))
    if (polyArea <= areaEps) {
      output.push({ vertices: poly.vertices })
      continue
    }

    const polyCount = poly2d.length
    if (polyCount === 0) continue
    let sumU = 0
    let sumV = 0
    for (const [u, v] of poly2d) {
      sumU += u
      sumV += v
    }
    const polyCenter: Vector2D = [sumU / polyCount, sumV / polyCount]

    const overlapping: Array<{ face: OperandFace; projected: Vector2D[] }> = []
    let baseCoveredArea = 0
    for (const face of sourceFaces) {
      const normalDot =
        plane[0] * face.plane[0] +
        plane[1] * face.plane[1] +
        plane[2] * face.plane[2]
      if (normalDot < 1 - 1e-7) continue
      if (Math.abs(plane[3] - face.plane[3]) > planeEps) continue
      if (
        bounds.maxX < face.bounds.minX - coordEps ||
        bounds.minX > face.bounds.maxX + coordEps ||
        bounds.maxY < face.bounds.minY - coordEps ||
        bounds.minY > face.bounds.maxY + coordEps ||
        bounds.maxZ < face.bounds.minZ - coordEps ||
        bounds.minZ > face.bounds.maxZ + coordEps
      ) {
        continue
      }

      const projected =
        face.dominantAxis === axis
          ? face.vertices2d
          : projectVertices2d(face.worldVertices, axis)
      const faceSign =
        face.dominantAxis === axis
          ? face.windingSign
          : computePolygonArea2d(projected) >= 0
            ? 1
            : -1

      let overlapArea = 0
      if (face.isConvex) {
        const clipped = clipConvexPolygon2d(poly2d, {
          vertices2d: projected,
          sign: faceSign,
          eps: coordEps,
        })
        overlapArea = Math.abs(computePolygonArea2d(clipped))
      } else if (
        isPointInPolygon2d(polyCenter, {
          vertices2d: projected,
          eps: coordEps,
        }) ||
        projected.some((pt) =>
          isPointInPolygon2d(pt, { vertices2d: poly2d, eps: coordEps }),
        )
      ) {
        overlapArea = Math.min(polyArea, face.area2d)
      }
      if (overlapArea > areaEps) {
        overlapping.push({ face, projected })
        if (!face.isCutter) baseCoveredArea += overlapArea
      }
    }

    const activeEntries =
      baseCoveredArea >= polyArea - areaEps * 8 &&
      overlapping.some((entry) => !entry.face.isCutter)
        ? overlapping.filter((entry) => !entry.face.isCutter)
        : overlapping

    if (activeEntries.length === 0) {
      output.push({ vertices: poly.vertices })
      continue
    }

    const colorKeys = new Set(activeEntries.map((entry) => entry.face.colorKey))
    if (colorKeys.size === 1) {
      const uniformColor = activeEntries[0]!.face.color
      output.push(
        uniformColor
          ? { vertices: poly.vertices, color: [...uniformColor] }
          : { vertices: poly.vertices },
      )
      continue
    }

    let pieces: Vector3D[][] = [poly.vertices]
    for (const { projected } of activeEntries) {
      for (let i = 0; i < projected.length; i++) {
        const origin = projected[i]!
        const end = projected[(i + 1) % projected.length]!
        pieces = pieces.flatMap((piece) =>
          splitPolygonByLine3d(piece, { origin, end, axis, eps: coordEps }),
        )
      }
    }

    for (const piece of pieces) {
      const piece2d = projectVertices2d(piece, axis)
      const pieceCount = piece2d.length
      if (pieceCount === 0) continue
      if (Math.abs(computePolygonArea2d(piece2d)) <= areaEps) continue
      let cx = 0
      let cy = 0
      for (const [u, v] of piece2d) {
        cx += u
        cy += v
      }
      const center: Vector2D = [cx / pieceCount, cy / pieceCount]
      const covering = activeEntries
        .filter(({ projected }) =>
          isPointInPolygon2d(center, {
            vertices2d: projected,
            eps: coordEps * 2,
          }),
        )
        .sort((left, right) => {
          if (left.face.isCutter !== right.face.isCutter) {
            return left.face.isCutter ? 1 : -1
          }
          if (Math.abs(left.face.area2d - right.face.area2d) > areaEps * 16) {
            return left.face.area2d - right.face.area2d
          }
          return right.face.operandIndex - left.face.operandIndex
        })
      const chosenColor = covering[0]?.face.color ?? null
      output.push(
        chosenColor
          ? { vertices: piece, color: [...chosenColor] }
          : { vertices: piece },
      )
    }
  }
  return output
}
