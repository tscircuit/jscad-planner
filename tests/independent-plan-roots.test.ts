import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import {
  executeJscadOperations,
  resolveReferencePlanes,
  type JscadOperation,
} from "../lib"

const roots: JscadOperation[] = [
  {
    type: "colorize",
    color: [1, 0, 0, 1],
    material: { metalness: 1 },
    shape: { type: "cube", size: 2 },
  },
  {
    type: "translate",
    vector: [1, 0, 0],
    shape: {
      type: "colorize",
      color: [0, 0, 1, 1],
      shape: { type: "cube", size: 2 },
    },
  },
]
const marker = (name: string): JscadOperation => ({
  type: "rectangle",
  size: [2, 2],
  name,
  reference: true,
})

test("root collections preserve overlapping solids; explicit unions still perform CSG", () => {
  const serialized = JSON.stringify(roots)
  const solids = executeJscadOperations(modeling as any, roots)
  expect(solids).toHaveLength(2)
  expect(solids.map((solid: any) => solid.color)).toEqual([
    [1, 0, 0, 1],
    [0, 0, 1, 1],
  ])
  expect(solids[0].material).toEqual({ metalness: 1 })
  expect(solids[1].material).toBeUndefined()
  for (const solid of solids)
    expect(modeling.measurements.measureVolume(solid)).toBeCloseTo(8)
  const union: JscadOperation = { type: "union", shapes: roots }
  expect(resolveReferencePlanes(union).geometry).toEqual(union)
  const combined = executeJscadOperations(modeling as any, union)
  expect(Array.isArray(combined)).toBe(false)
  expect(modeling.measurements.measureVolume(combined)).toBeCloseTo(12)
  expect(JSON.stringify(roots)).toBe(serialized)
})

test("reference extraction shares one namespace across independent roots", () => {
  const input = [
    ...roots,
    {
      type: "translate",
      vector: [0, 0, 5],
      shape: marker("mount"),
    } as JscadOperation,
  ]
  const { geometry, referencePlanes } = resolveReferencePlanes(input)
  expect(geometry).toEqual(roots)
  expect(referencePlanes[0].origin).toEqual([0, 0, 5])
  expect(executeJscadOperations(modeling as any, input)).toHaveLength(2)
  expect(() =>
    executeJscadOperations(modeling as any, [
      ...roots,
      marker("same"),
      marker("same"),
    ]),
  ).toThrow("Duplicate reference")
  expect(resolveReferencePlanes([marker("only")]).geometry).toBeUndefined()
  expect(() =>
    executeJscadOperations(modeling as any, [marker("only")]),
  ).toThrow("only reference")
  // Retain the historical single-root result, including a one-element array.
  expect(executeJscadOperations(modeling as any, [roots[0]])).toEqual(
    executeJscadOperations(modeling as any, roots[0]),
  )
})
