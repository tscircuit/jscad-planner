import type { BooleanKind } from "./color-types"
import { preserveBooleanColors } from "./preserve-boolean-colors"

export function combineBooleanShapes<ShapeT>(options: {
  kind: BooleanKind
  shapes: ShapeT[]
  combine: (...shapes: ShapeT[]) => ShapeT
}): ShapeT {
  const combined = preserveBooleanColors({
    kind: options.kind,
    shapes: options.shapes,
    result: options.combine(...options.shapes),
  })
  if (combined && typeof combined === "object" && "material" in combined) {
    const copy = Object.assign({}, combined)
    Reflect.deleteProperty(copy, "material")
    return copy
  }
  return combined
}
