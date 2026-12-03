import { assignPolygonColors } from "./assign-polygon-colors"
import {
  BOOLEAN_POLYGON_COLORS,
  type BooleanKind,
  type ColoredPolygon3,
  IDENTITY_TRANSFORM_MATRIX,
  type RgbaColor,
} from "./color-types"
import { extractSourceFaces } from "./extract-source-faces"
import { isColoredGeom2 } from "./is-colored-geom2"
import { isColoredGeom3 } from "./is-colored-geom3"
import { normalizeRgbaColor } from "./normalize-rgba-color"
import { transformPolygonVertices } from "./transform-polygon-vertices"

export function preserveBooleanColors<T>(options: {
  kind: BooleanKind
  shapes: unknown[]
  result: T
}): T {
  const { kind, shapes, result } = options

  if (isColoredGeom2(result) && shapes.every(isColoredGeom2)) {
    if (shapes.length === 0) return result
    if (kind === "subtract") {
      const baseColor = normalizeRgbaColor(shapes[0]?.color)
      if (!baseColor) return result
      return Object.assign({}, result, { color: [...baseColor] })
    }
    const firstColor = normalizeRgbaColor(shapes[0]?.color)
    if (!firstColor) return result
    const firstKey = firstColor.join(",")
    const allSame = shapes.every(
      (shape) => normalizeRgbaColor(shape.color)?.join(",") === firstKey,
    )
    return allSame
      ? Object.assign({}, result, { color: [...firstColor] })
      : result
  }

  if (!isColoredGeom3(result) || !shapes.every(isColoredGeom3)) {
    return result
  }
  if (result.polygons.length === 0 || shapes.length === 0) {
    return result
  }

  const hasAnyColor = shapes.some(
    (shape) =>
      normalizeRgbaColor(shape.color) !== null ||
      shape.polygons.some((poly) => normalizeRgbaColor(poly.color) !== null),
  )
  if (!hasAnyColor) return result

  let uniformFastColor: RgbaColor | null = null
  if (kind === "subtract") {
    const base = shapes[0]!
    const baseColors = new Set<string>()
    let baseUniform: RgbaColor | null = null
    for (const poly of base.polygons) {
      const c = normalizeRgbaColor(poly.color) ?? normalizeRgbaColor(base.color)
      if (!c) {
        baseColors.add("none")
      } else {
        baseColors.add(c.join(","))
        baseUniform = c
      }
    }
    if (baseColors.size === 1 && baseUniform !== null) {
      const baseKey = baseUniform.join(",")
      const cuttersCompatible = shapes.slice(1).every((cutter) => {
        const cutterColor = normalizeRgbaColor(cutter.color)
        return cutter.polygons.every((poly) => {
          const pc = normalizeRgbaColor(poly.color) ?? cutterColor
          return pc === null || pc.join(",") === baseKey
        })
      })
      if (cuttersCompatible) uniformFastColor = baseUniform
    }
  } else {
    const operandColors = new Set<string>()
    let candidateColor: RgbaColor | null = null
    for (const shape of shapes) {
      for (const poly of shape.polygons) {
        const c =
          normalizeRgbaColor(poly.color) ?? normalizeRgbaColor(shape.color)
        if (!c) {
          operandColors.add("none")
        } else {
          operandColors.add(c.join(","))
          candidateColor = c
        }
      }
    }
    if (operandColors.size === 1 && candidateColor !== null) {
      uniformFastColor = candidateColor
    }
  }

  if (uniformFastColor !== null) {
    const strippedPolygons = result.polygons.some((poly) => "color" in poly)
      ? result.polygons.map(({ color: _unused, ...rest }) => rest)
      : result.polygons
    const uniformCopy = Object.assign({}, result, {
      polygons: strippedPolygons,
      color: [...uniformFastColor],
    })
    Reflect.deleteProperty(uniformCopy, BOOLEAN_POLYGON_COLORS)
    return uniformCopy
  }

  const worldResultPolygons: ColoredPolygon3[] = result.polygons.map(
    (poly) => ({
      vertices: transformPolygonVertices(poly.vertices, result.transforms),
    }),
  )
  const sourceFaces = extractSourceFaces({
    shapes,
    isSubtract: kind === "subtract",
  })
  const coloredPolygons = assignPolygonColors(worldResultPolygons, sourceFaces)

  const outputKeys = new Set<string>()
  let singleOutputColor: RgbaColor | null = null
  for (const poly of coloredPolygons) {
    const normalized = normalizeRgbaColor(poly.color)
    if (!normalized) {
      outputKeys.add("none")
    } else {
      outputKeys.add(normalized.join(","))
      singleOutputColor = normalized
    }
  }

  if (outputKeys.size === 1 && singleOutputColor !== null) {
    const cleanPolygons = coloredPolygons.map(({ vertices }) => ({ vertices }))
    const uniformResult = Object.assign({}, result, {
      polygons: cleanPolygons,
      transforms: [...IDENTITY_TRANSFORM_MATRIX],
      color: [...singleOutputColor],
    })
    Reflect.deleteProperty(uniformResult, BOOLEAN_POLYGON_COLORS)
    return uniformResult
  }

  const clone = Object.assign({}, result, {
    polygons: coloredPolygons,
    transforms: [...IDENTITY_TRANSFORM_MATRIX],
    [BOOLEAN_POLYGON_COLORS]: true,
  })
  if ("color" in clone) {
    delete clone.color
  }
  return clone
}
