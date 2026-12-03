import type { Matrix4, Vector2D, Vector3D } from "../jscad-operations-types"

export type RgbaColor = [number, number, number, number]
export type DominantAxis = 0 | 1 | 2
export type FacePlane = [number, number, number, number]
export type BooleanKind = "union" | "subtract" | "intersect"

export interface FaceBounds {
  minX: number
  maxX: number
  minY: number
  maxY: number
  minZ: number
  maxZ: number
}

export interface ColoredPolygon3 {
  vertices: Vector3D[]
  plane?: FacePlane
  color?: readonly number[]
}

export interface ColoredGeom3 {
  polygons: ColoredPolygon3[]
  transforms: ArrayLike<number>
  color?: readonly number[]
  isRetesselated?: boolean
}

export interface ColoredGeom2 {
  sides: [Vector2D, Vector2D][]
  transforms: ArrayLike<number>
  color?: readonly number[]
}

export interface OperandFace {
  worldVertices: Vector3D[]
  vertices2d: Vector2D[]
  plane: FacePlane
  bounds: FaceBounds
  dominantAxis: DominantAxis
  area2d: number
  windingSign: 1 | -1
  isConvex: boolean
  color: RgbaColor | null
  colorKey: string
  isCutter: boolean
  operandIndex: number
}

export const IDENTITY_TRANSFORM_MATRIX: Matrix4 = [
  1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
]

export const BOOLEAN_POLYGON_COLORS = Symbol(
  "jscad-planner.booleanPolygonColors",
)
