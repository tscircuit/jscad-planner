import { expect, test } from "bun:test"
import assert from "node:assert/strict"
import jscad from "@jscad/modeling"
import compatible from "@tscircuit/jscad"
import {
  type JscadOperation,
  executeJscadOperations,
  jscadPlanner as p,
} from "../lib"
import { executeModelingPlan } from "./fixtures/execute-modeling-plan"

const roundTrip = (plan: JscadOperation): JscadOperation =>
  JSON.parse(JSON.stringify(plan))

test("subtract preserves base color with uncolored cutters and applies colored cutter walls", () => {
  const greenBase = p.colors.colorize(
    [0, 0.8, 0.2],
    p.primitives.cuboid({ size: [8, 8, 4] }),
  )
  const plainHole = p.primitives.cylinder({ radius: 1.5, height: 6 })
  const drilled = executeModelingPlan(
    roundTrip(p.booleans.subtract(greenBase, plainHole)),
  )
  assert(jscad.geometries.geom3.isA(drilled))
  expect(drilled.color).toEqual([0, 0.8, 0.2, 1])

  const goldHole = p.colors.colorize([0.9, 0.7, 0.1], plainHole)
  const plated = executeModelingPlan(
    roundTrip(p.booleans.subtract(greenBase, goldHole)),
  )
  assert(jscad.geometries.geom3.isA(plated))
  expect(plated.color).toBeUndefined()
  const platedColors = new Set(
    jscad.geometries.geom3
      .toPolygons(plated)
      .map((poly) => JSON.stringify(poly.color)),
  )
  expect(platedColors.has("[0,0.8,0.2,1]")).toBe(true)
  expect(platedColors.has("[0.9,0.7,0.1,1]")).toBe(true)

  // A cutter that only touches the exterior without cutting does not repaint the base face.
  const kissingCutter = p.colors.colorize(
    [1, 0, 0],
    p.transforms.translate([0, 0, 4], p.primitives.cuboid({ size: [8, 8, 4] })),
  )
  const untouched = executeModelingPlan(
    roundTrip(p.booleans.subtract(greenBase, kissingCutter)),
  )
  assert(jscad.geometries.geom3.isA(untouched))
  expect(untouched.color).toEqual([0, 0.8, 0.2, 1])
})

test("transforms and mirror scaling preserve multicolor union polygon colors and references", () => {
  const assembly = p.booleans.union(
    p.colors.colorize(
      [0, 0.42, 1],
      p.transforms.rotateZ(
        Math.PI / 4,
        p.transforms.translate(
          [-4, 0, 0],
          p.primitives.cuboid({ size: [3, 3, 2] }),
        ),
      ),
    ),
    p.colors.colorize(
      [1, 0.2, 0.13],
      p.transforms.translate(
        [4, 0, 0],
        p.primitives.cuboid({ size: [3, 3, 2] }),
      ),
    ),
    p.extrusions.extrudeLinear(
      { height: 2, topOutlineName: "cap" },
      p.primitives.rectangle({ size: [1, 1] }),
    ),
  )

  const mirrorX: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ] = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

  const transformedPlan = p.transforms.translate(
    [2, -3, 5],
    p.transforms.transform(
      mirrorX,
      p.transforms.scale([2, 1, 1], p.transforms.rotateX(0.3, assembly)),
    ),
  )

  const solid = executeModelingPlan(roundTrip(transformedPlan))
  assert(jscad.geometries.geom3.isA(solid))
  expect(jscad.measurements.measureVolume(solid)).toBeCloseTo(76)

  const referenced = executeJscadOperations(
    // @ts-expect-error Compatible JSCAD overloads match @jscad/modeling rather than the simplified adapter interface.
    compatible,
    roundTrip(transformedPlan),
  )
  assert(jscad.geometries.geom3.isA(referenced))
  expect(compatible.references.list(referenced)).toContain("cap")

  const colors = new Set(
    jscad.geometries.geom3
      .toPolygons(solid)
      .map((poly) => (poly.color ? JSON.stringify(poly.color) : "uncolored")),
  )
  expect(colors.has("[0,0.42,1,1]")).toBe(true)
  expect(colors.has("[1,0.2,0.13,1]")).toBe(true)
  expect(colors.has("uncolored")).toBe(true)
})

test("geom2 booleans preserve uniform color and subtract base color", () => {
  const redSquare = p.colors.colorize(
    [1, 0, 0],
    p.primitives.rectangle({ size: [4, 4] }),
  )
  const redOffset = p.colors.colorize(
    [1, 0, 0],
    p.primitives.rectangle({ size: [4, 4], center: [2, 0] }),
  )
  const union2d = executeModelingPlan(
    roundTrip(p.booleans.union(redSquare, redOffset)),
  )
  assert(jscad.geometries.geom2.isA(union2d))
  expect(union2d.color).toEqual([1, 0, 0, 1])

  const hole2d = p.primitives.rectangle({ size: [1, 1] })
  const diff2d = executeModelingPlan(
    roundTrip(p.booleans.subtract(redSquare, hole2d)),
  )
  assert(jscad.geometries.geom2.isA(diff2d))
  expect(diff2d.color).toEqual([1, 0, 0, 1])
})
