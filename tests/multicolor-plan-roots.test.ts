import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import type { Geom3 } from "@jscad/modeling/src/geometries/geom3"
import {
  executeJscadOperations,
  resolveReferencePlanes,
  type JscadOperation,
} from "../lib"
import { encodePNG, renderDrawCalls, type DrawCall } from "poppygl"
import "bun-match-svg"
const parts: JscadOperation[] = [
  {
    type: "colorize",
    color: [1, 0, 0],
    shape: {
      type: "translate",
      vector: [-1.5, 0, 0],
      shape: { type: "cuboid", size: [2, 2, 2] },
    },
  },
  {
    type: "colorize",
    color: [0, 0, 1],
    shape: {
      type: "translate",
      vector: [1.5, 0, 0],
      shape: { type: "cuboid", size: [2, 2, 2] },
    },
  },
]

function drawCall(shape: Geom3, offset: number): DrawCall {
  const [r = 1, g = 1, b = 1, a = 1] = shape.color ?? []
  const positions: number[] = []
  for (const polygon of modeling.geometries.geom3.toPolygons(shape)) {
    for (let i = 1; i < polygon.vertices.length - 1; i++) {
      positions.push(
        ...polygon.vertices[0],
        ...polygon.vertices[i],
        ...polygon.vertices[i + 1],
      )
    }
  }
  const matrix = modeling.maths.mat4.fromTranslation(
    modeling.maths.mat4.create(),
    [offset, 0, 0],
  )
  return {
    positions: new Float32Array(positions),
    normals: null,
    uvs: null,
    indices: null,
    model: new Float32Array(matrix),
    material: {
      baseColorFactor: [r, g, b, a],
      baseColorTexture: null,
    },
  }
}

test("reference extraction preserves independent colored roots", async () => {
  const { geometry: plan } = resolveReferencePlanes(
    JSON.parse(JSON.stringify(parts)),
  )
  const planned: Geom3[] = (Array.isArray(plan) ? plan : [plan]).map(
    (operation) => executeJscadOperations(modeling as any, operation),
  )
  const native: Geom3[] = parts.map((part) =>
    executeJscadOperations(modeling as any, part),
  )
  expect(native.map((shape) => shape.color)).toEqual([
    [1, 0, 0, 1],
    [0, 0, 1, 1],
  ])
  expect(planned).toHaveLength(2)
  expect(planned.map((shape) => shape.color)).toEqual(
    native.map((shape) => shape.color),
  )
  for (const shape of planned)
    expect(modeling.measurements.measureVolume(shape)).toBeCloseTo(8)
  const executed: Geom3[] = executeJscadOperations(modeling as any, parts)
  expect(
    executed.map((shape) => modeling.geometries.geom3.toPolygons(shape)),
  ).toEqual(planned.map((shape) => modeling.geometries.geom3.toPolygons(shape)))

  const rendered = renderDrawCalls(
    [
      ...planned.map((shape) => drawCall(shape, -4)),
      ...native.map((shape) => drawCall(shape, 4)),
    ],
    {
      width: 640,
      height: 280,
      up: "z+",
      projection: "orthographic",
      orthographicHeight: 7,
      camPos: [0, -18, 15],
      lookAt: [0, 0, 0],
      ambient: 0.7,
      backgroundColor: "#dddddd",
    },
  )
  // Left: after reference extraction. Right: the same roots executed independently.
  const png = Buffer.from(await encodePNG(rendered.bitmap)).toString("base64")
  await expect(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310"><rect width="640" height="310" fill="#ddd"/><image width="640" height="280" href="data:image/png;base64,${png}"/><g font-family="sans-serif" font-size="16" text-anchor="middle"><text x="160" y="300">After reference extraction</text><text x="480" y="300">Independent roots</text></g></svg>`,
  ).toMatchSvgSnapshot(import.meta.path)
})
