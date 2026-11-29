import { expect, test } from "bun:test"
import { executeJscadOperations, jscadPlanner } from "../lib"

test("planner replay does not hoist child materials onto parent transform or subtract operations", () => {
  const silver = { color: "silver", metalness: 1 }
  const translated = jscadPlanner.transforms.translate(
    [5, 0, 0],
    jscadPlanner.materials.applyMaterial(
      silver,
      jscadPlanner.primitives.cube({ size: 2 }),
    ),
  )
  const subtracted = jscadPlanner.booleans.subtract(
    jscadPlanner.primitives.cube({ size: 4, material: silver }),
    jscadPlanner.primitives.sphere({ radius: 1 }),
  )

  expect(executeJscadOperations(jscadPlanner, translated)).toEqual(translated)
  expect(executeJscadOperations(jscadPlanner, subtracted)).toEqual(subtracted)
})
