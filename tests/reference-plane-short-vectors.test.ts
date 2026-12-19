import { expect, test } from "bun:test"
import {
  executeJscadOperations,
  jscadPlanner,
  resolveReferencePlanes,
} from "../lib"
import { executeModelingPlan } from "./fixtures/execute-modeling-plan"

const refRect = (name: string) =>
  jscadPlanner.primitives.rectangle({
    name,
    reference: true,
    size: [4, 2],
    center: [1, 2],
  })

test("resolveReferencePlanes pads 1D and 2D translate/scale/rotate vectors like @jscad/modeling", () => {
  const plan = [
    jscadPlanner.primitives.cube({ size: 2 }),
    jscadPlanner.transforms.translate([10, 20], refRect("t2d")),
    jscadPlanner.transforms.translate([5], refRect("t1d")),
    jscadPlanner.transforms.scale([2, 3], refRect("s2d")),
    jscadPlanner.transforms.scale([2], refRect("s1d")),
    jscadPlanner.transforms.rotate([Math.PI / 2], refRect("r1d")),
    jscadPlanner.transforms.rotate([0, Math.PI / 2], refRect("r2d")),
  ]

  const { referencePlanes } = resolveReferencePlanes(plan)
  const byName = new Map(referencePlanes.map((plane) => [plane.name, plane]))

  expect(byName.get("t2d")?.origin).toEqual([11, 22, 0])
  expect(byName.get("t2d")?.normal).toEqual([0, 0, 1])

  expect(byName.get("t1d")?.origin).toEqual([6, 2, 0])
  expect(byName.get("t1d")?.normal).toEqual([0, 0, 1])

  expect(byName.get("s2d")?.origin).toEqual([2, 6, 0])
  expect(byName.get("s2d")?.normal).toEqual([0, 0, 1])

  expect(byName.get("s1d")?.origin).toEqual([2, 2, 0])
  expect(byName.get("s1d")?.normal).toEqual([0, 0, 1])

  const r1d = byName.get("r1d")!
  expect(r1d.origin[0]).toBeCloseTo(1, 6)
  expect(r1d.origin[1]).toBeCloseTo(0, 6)
  expect(r1d.origin[2]).toBeCloseTo(2, 6)
  expect(r1d.normal[0]).toBeCloseTo(0, 6)
  expect(r1d.normal[1]).toBeCloseTo(-1, 6)
  expect(r1d.normal[2]).toBeCloseTo(0, 6)

  const r2d = byName.get("r2d")!
  expect(r2d.origin[0]).toBeCloseTo(0, 6)
  expect(r2d.origin[1]).toBeCloseTo(2, 6)
  expect(r2d.origin[2]).toBeCloseTo(-1, 6)
  expect(r2d.normal[0]).toBeCloseTo(1, 6)
  expect(r2d.normal[1]).toBeCloseTo(0, 6)
  expect(r2d.normal[2]).toBeCloseTo(0, 6)
})

test("executeJscadOperations handles extrudeLinear when options are omitted", () => {
  const plan = jscadPlanner.extrusions.extrudeLinear(
    undefined as any,
    jscadPlanner.primitives.rectangle({ size: [4, 2] }),
  )
  const solid = executeModelingPlan(plan) as { polygons: unknown[] }
  expect(solid.polygons.length).toBeGreaterThan(0)
})

test("executeJscadOperations handles extrudeLinear with undefined options on a legacy adapter", () => {
  const received: unknown[] = []
  const legacyAdapter = {
    primitives: {
      rectangle: () => ({ id: "rect" }),
    },
    extrusions: {
      extrudeLinear: (options: unknown, shape: unknown) => {
        received.push(options)
        return { extruded: shape }
      },
    },
  } as any
  const plan = jscadPlanner.extrusions.extrudeLinear(
    undefined as any,
    jscadPlanner.primitives.rectangle({ size: [4, 2] }),
  )
  expect(executeJscadOperations(legacyAdapter, plan)).toEqual({
    extruded: { id: "rect" },
  })
  expect(received).toEqual([{}])
})
