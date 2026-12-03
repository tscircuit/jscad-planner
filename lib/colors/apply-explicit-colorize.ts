import { BOOLEAN_POLYGON_COLORS } from "./color-types"
import { isColoredGeom3 } from "./is-colored-geom3"

export function applyExplicitColorize<ShapeT>(result: ShapeT): ShapeT {
  if (!isColoredGeom3(result)) return result
  const hasInnerPolygonColors = result.polygons.some(
    (poly) => "color" in poly && poly.color !== undefined,
  )
  if (
    !hasInnerPolygonColors &&
    Reflect.get(result, BOOLEAN_POLYGON_COLORS) !== true
  ) {
    return result
  }
  const cleanPolygons = result.polygons.map(
    ({ color: _unused, ...rest }) => rest,
  )
  const copy = Object.assign({}, result, { polygons: cleanPolygons })
  Reflect.deleteProperty(copy, BOOLEAN_POLYGON_COLORS)
  return copy
}
