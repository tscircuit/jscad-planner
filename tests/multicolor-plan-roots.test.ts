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
  const independent: Geom3[] = parts.map((part) =>
    executeJscadOperations(modeling as any, part),
  )
  expect(independent.map((shape) => shape.color)).toEqual([
    [1, 0, 0, 1],
    [0, 0, 1, 1],
  ])
  // Reproduction: extracting references silently unions independent roots.
  // The single resulting solid loses both colors even without any references.
  expect(planned).toHaveLength(2)
  expect(planned.map((shape) => shape.color)).toEqual(
    independent.map((shape) => shape.color),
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
      ...independent.map((shape) => drawCall(shape, 4)),
    ],
    {
      width: 900,
      height: 300,
      up: "z+",
      projection: "orthographic",
      orthographicHeight: 7,
      camPos: [0, -18, 15],
      lookAt: [0, 0, 0],
      ambient: 0.7,
      backgroundColor: "#dddddd",
    },
  )
  const png = Buffer.from(await encodePNG(rendered.bitmap)).toString("base64")
  const summary = planned
    .map((shape) => (shape.color ? "colored" : "uncolored"))
    .join(" + ")
  await expect(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="480">
      <rect width="900" height="480" fill="#fff"/>
      <g font-family="sans-serif" fill="#171717" text-anchor="middle">
        <text x="450" y="30" font-size="22" font-weight="bold">Planner-only case: independent red and blue operations</text>
        <text x="225" y="70" font-size="20" font-weight="bold">ACTUAL: resolve roots together</text>
        <text x="675" y="70" font-size="20" font-weight="bold">EXPECTED: execute separately</text>
        <text x="225" y="96" font-size="14">resolveReferencePlanes([red, blue]) → execute</text>
        <text x="675" y="96" font-size="14">[execute(red), execute(blue)]</text>
      </g>
      <image y="115" width="900" height="300" href="data:image/png;base64,${png}"/>
      <line x1="450" y1="115" x2="450" y2="415" stroke="#aaa"/>
      <g font-family="sans-serif" font-size="18" fill="#171717" text-anchor="middle">
        <text x="225" y="446">${planned.length} ${planned.length === 1 ? "geometry" : "geometries"}: ${summary}</text>
        <text x="675" y="446">2 geometries: red + blue</text>
        <text x="450" y="472" font-size="13">This isolates reference extraction. The separate JSX compiler bug is reproduced in jscad-fiber.</text>
      </g>
    </svg>`,
  ).toMatchSvgSnapshot(import.meta.path)
})
