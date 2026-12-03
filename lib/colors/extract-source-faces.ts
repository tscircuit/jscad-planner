import type { ColoredGeom3, DominantAxis, OperandFace } from "./color-types"
import { computeFaceBounds } from "./compute-face-bounds"
import { computeFacePlane } from "./compute-face-plane"
import { computePolygonArea2d } from "./compute-polygon-area-2d"
import { isConvexPolygon2d } from "./is-convex-polygon-2d"
import { normalizeRgbaColor } from "./normalize-rgba-color"
import { projectVertices2d } from "./project-vertices-2d"
import { transformPolygonVertices } from "./transform-polygon-vertices"

export function extractSourceFaces(options: {
  shapes: ColoredGeom3[]
  isSubtract: boolean
}): OperandFace[] {
  const faces: OperandFace[] = []
  const baseVolumeColor = options.isSubtract
    ? normalizeRgbaColor(options.shapes[0]?.color)
    : null

  for (
    let operandIndex = 0;
    operandIndex < options.shapes.length;
    operandIndex++
  ) {
    const shape = options.shapes[operandIndex]!
    const isCutter = options.isSubtract && operandIndex > 0
    const shapeColor = normalizeRgbaColor(shape.color)

    for (const polygon of shape.polygons) {
      if (!Array.isArray(polygon.vertices) || polygon.vertices.length < 3) {
        continue
      }
      const worldVertices = transformPolygonVertices(
        polygon.vertices,
        shape.transforms,
      )
      if (isCutter) worldVertices.reverse()

      const plane = computeFacePlane(worldVertices)
      if (!plane) continue

      const absX = Math.abs(plane[0])
      const absY = Math.abs(plane[1])
      const absZ = Math.abs(plane[2])
      const dominantAxis: DominantAxis =
        absX >= absY && absX >= absZ ? 0 : absY >= absZ ? 1 : 2
      const vertices2d = projectVertices2d(worldVertices, dominantAxis)
      const signedArea = computePolygonArea2d(vertices2d)
      const area2d = Math.abs(signedArea)
      if (area2d <= 1e-24) continue

      const authoredColor = normalizeRgbaColor(polygon.color) ?? shapeColor
      const color = authoredColor ?? (isCutter ? baseVolumeColor : null)
      const colorKey = color ? color.join(",") : "none"

      faces.push({
        worldVertices,
        vertices2d,
        plane,
        bounds: computeFaceBounds(worldVertices),
        dominantAxis,
        area2d,
        windingSign: signedArea >= 0 ? 1 : -1,
        isConvex: isConvexPolygon2d(vertices2d),
        color,
        colorKey,
        isCutter,
        operandIndex,
      })
    }
  }
  return faces
}
