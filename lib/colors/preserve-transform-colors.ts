import {
  BOOLEAN_POLYGON_COLORS,
  type ColoredPolygon3,
  IDENTITY_TRANSFORM_MATRIX,
} from "./color-types"
import { isColoredGeom3 } from "./is-colored-geom3"
import { isIdentityTransform } from "./is-identity-transform"
import { normalizeRgbaColor } from "./normalize-rgba-color"
import { transformPolygonVertices } from "./transform-polygon-vertices"

export function preserveTransformColors<ShapeT>(
  source: unknown,
  result: ShapeT,
): ShapeT {
  if (
    !source ||
    typeof source !== "object" ||
    Reflect.get(source, BOOLEAN_POLYGON_COLORS) !== true
  ) {
    return result
  }
  if (!isColoredGeom3(result) || isIdentityTransform(result.transforms)) {
    return result
  }
  const bakedPolygons: ColoredPolygon3[] = result.polygons.map((poly) => {
    const vertices = transformPolygonVertices(poly.vertices, result.transforms)
    const normalized = normalizeRgbaColor(poly.color)
    return normalized ? { vertices, color: [...normalized] } : { vertices }
  })
  return Object.assign({}, result, {
    polygons: bakedPolygons,
    transforms: [...IDENTITY_TRANSFORM_MATRIX],
    [BOOLEAN_POLYGON_COLORS]: true,
  })
}
