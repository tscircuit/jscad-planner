import { expect, test } from "bun:test"
import assert from "node:assert/strict"
import jscad from "@jscad/modeling"
import {
  type JscadOperation,
  executeJscadOperations,
  jscadPlanner as p,
} from "../lib"
import { executeModelingPlan } from "./fixtures/execute-modeling-plan"

const roundTrip = (plan: JscadOperation): JscadOperation =>
  JSON.parse(JSON.stringify(plan))

test("uniformly colored union and intersect preserve top-level geometry color", () => {
  const redA = p.colors.colorize([1, 0, 0], p.primitives.cube({ size: 2 }))
  const redB = p.colors.colorize(
    [1, 0, 0],
    p.primitives.cube({ size: 2, center: [1, 0, 0] }),
  )

  const unioned = executeModelingPlan(roundTrip(p.booleans.union(redA, redB)))
  assert(jscad.geometries.geom3.isA(unioned))
  expect(unioned.color).toEqual([1, 0, 0, 1])
  expect(
    jscad.geometries.geom3
      .toPolygons(unioned)
      .every((poly) => poly.color === undefined),
  ).toBe(true)
  expect(jscad.measurements.measureVolume(unioned)).toBeCloseTo(12)

  const intersected = executeModelingPlan(
    roundTrip(p.booleans.intersect(redA, redB)),
  )
  assert(jscad.geometries.geom3.isA(intersected))
  expect(intersected.color).toEqual([1, 0, 0, 1])
  expect(jscad.measurements.measureVolume(intersected)).toBeCloseTo(4)
})

test("touching coplanar cuboids of different colors split merged faces along the seam", () => {
  const leftRed = p.colors.colorize(
    [1, 0, 0],
    p.primitives.cuboid({ size: [2, 2, 2] }),
  )
  const rightBlue = p.colors.colorize(
    [0, 0, 1],
    p.transforms.translate([2, 0, 0], p.primitives.cuboid({ size: [2, 2, 2] })),
  )

  const combined = executeModelingPlan(
    roundTrip(p.booleans.union(leftRed, rightBlue)),
  )
  assert(jscad.geometries.geom3.isA(combined))
  expect(combined.color).toBeUndefined()
  expect(jscad.measurements.measureVolume(combined)).toBeCloseTo(16)

  const polygons = jscad.geometries.geom3.toPolygons(combined)
  for (const poly of polygons) {
    const avgX =
      poly.vertices.reduce((sum, [x]) => sum + x, 0) / poly.vertices.length
    expect(poly.color).toEqual(avgX < 1 ? [1, 0, 0, 1] : [0, 0, 1, 1])
  }
})

test("flush inlay pad on a colored board retains both colors", () => {
  const board = p.colors.colorize(
    [0.08, 0.4, 0.29],
    p.primitives.cuboid({ size: [10, 10, 2] }),
  )
  const pad = p.colors.colorize(
    [0.85, 0.68, 0.2],
    p.primitives.cuboid({ size: [2, 2, 2] }),
  )

  const combined = executeModelingPlan(roundTrip(p.booleans.union(board, pad)))
  assert(jscad.geometries.geom3.isA(combined))
  expect(jscad.measurements.measureVolume(combined)).toBeCloseTo(200)

  const topFaces = jscad.geometries.geom3
    .toPolygons(combined)
    .filter((poly) => poly.vertices.every(([, , z]) => Math.abs(z - 1) < 1e-6))
  const topColors = new Set(topFaces.map((poly) => JSON.stringify(poly.color)))
  expect(topColors.has("[0.08,0.4,0.29,1]")).toBe(true)
  expect(topColors.has("[0.85,0.68,0.2,1]")).toBe(true)
})

test("union of colored and uncolored shapes keeps uncolored faces uncolored", () => {
  const blue = p.colors.colorize(
    [0, 0, 1],
    p.transforms.translate([-4, 0, 0], p.primitives.cube({ size: 2 })),
  )
  const plain = p.transforms.translate(
    [4, 0, 0],
    p.primitives.cube({ size: 2 }),
  )

  const combined = executeModelingPlan(roundTrip(p.booleans.union(blue, plain)))
  assert(jscad.geometries.geom3.isA(combined))
  expect(combined.color).toBeUndefined()

  const polygons = jscad.geometries.geom3.toPolygons(combined)
  const blueFaces = polygons.filter((poly) => poly.color !== undefined)
  const plainFaces = polygons.filter((poly) => poly.color === undefined)
  expect(blueFaces).toHaveLength(6)
  expect(plainFaces).toHaveLength(6)
})

test("explicit outer colorize overrides inner boolean polygon colors", () => {
  const innerUnion = p.booleans.union(
    p.colors.colorize(
      [0, 0, 1],
      p.transforms.translate([-3, 0, 0], p.primitives.cube({ size: 2 })),
    ),
    p.colors.colorize(
      [1, 0, 0],
      p.transforms.translate([3, 0, 0], p.primitives.cube({ size: 2 })),
    ),
  )
  const painted = executeModelingPlan(
    roundTrip(p.colors.colorize([0, 1, 0], innerUnion)),
  )
  assert(jscad.geometries.geom3.isA(painted))
  expect(painted.color).toEqual([0, 1, 0, 1])
  for (const poly of jscad.geometries.geom3.toPolygons(painted)) {
    expect(poly.color ?? painted.color).toEqual([0, 1, 0, 1])
  }
})

test("intersect preserves per-operand face colors and planner replay stays clean", () => {
  const red = p.colors.colorize([1, 0, 0], p.primitives.cube({ size: 4 }))
  const blue = p.colors.colorize(
    [0, 0, 1],
    p.primitives.cube({ size: 4, center: [2, 0, 0] }),
  )
  const plan = p.booleans.intersect(red, blue)
  expect(executeJscadOperations(p, roundTrip(plan))).toEqual(plan)

  const solid = executeModelingPlan(roundTrip(plan))
  assert(jscad.geometries.geom3.isA(solid))
  expect(jscad.measurements.measureVolume(solid)).toBeCloseTo(32)
  const colors = new Set(
    jscad.geometries.geom3
      .toPolygons(solid)
      .map((poly) => JSON.stringify(poly.color)),
  )
  expect(colors.has("[1,0,0,1]")).toBe(true)
  expect(colors.has("[0,0,1,1]")).toBe(true)
})
