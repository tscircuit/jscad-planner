import { expect, test } from "bun:test"
import assert from "node:assert/strict"
import { mkdirSync } from "node:fs"
import jscad from "@jscad/modeling"
import type { JscadOperation } from "../lib"
import { executeModelingPlan } from "./fixtures/execute-modeling-plan"
import { renderIsometricSvg } from "./fixtures/render-isometric-svg"

const shapes: JscadOperation[] = [
  {
    type: "colorize",
    color: [0, 0.42, 1],
    shape: {
      type: "translate",
      vector: [-5, 0, 0],
      shape: { type: "cuboid", size: [8, 8, 3] },
    },
  },
  {
    type: "colorize",
    color: [1, 0.2, 0.13],
    shape: {
      type: "translate",
      vector: [5, 0, 0],
      shape: { type: "cuboid", size: [8, 8, 3] },
    },
  },
]

test("ORBIT assembly union retains child colours matching separate execution", async () => {
  const combined = executeModelingPlan({ type: "union", shapes })
  assert(jscad.geometries.geom3.isA(combined))

  const separate = shapes.map((shape) => {
    const evaluated = executeModelingPlan(shape)
    assert(jscad.geometries.geom3.isA(evaluated))
    return evaluated
  })

  expect(separate.map((solid) => solid.color)).toEqual([
    [0, 0.42, 1, 1],
    [1, 0.2, 0.13, 1],
  ])
  expect(combined.color).toBeUndefined()
  expect(jscad.measurements.measureVolume(combined)).toBeCloseTo(384)

  const polygons = jscad.geometries.geom3.toPolygons(combined)
  expect(polygons).toHaveLength(12)
  expect(
    polygons.filter((poly) => JSON.stringify(poly.color) === "[0,0.42,1,1]"),
  ).toHaveLength(6)
  expect(
    polygons.filter((poly) => JSON.stringify(poly.color) === "[1,0.2,0.13,1]"),
  ).toHaveLength(6)

  const svg = renderIsometricSvg({
    panels: [
      { geometries: [combined], centerX: 225 },
      { geometries: separate, centerX: 675 },
    ],
  })

  const directory = `${import.meta.dir}/__snapshots__`
  const snapshotPath = `${directory}/orbit-union-colors.snap.svg`
  if (process.env.BUN_UPDATE_SNAPSHOTS === "1") {
    mkdirSync(directory, { recursive: true })
    await Bun.write(snapshotPath, svg)
  }
  expect(svg).toBe(await Bun.file(snapshotPath).text())
})
