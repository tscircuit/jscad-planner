import jscad from "@jscad/modeling"
import type { Geom3 } from "@jscad/modeling/src/geometries/types"

export function renderIsometricSvg(options: {
  panels: Array<{ geometries: Geom3[]; centerX: number }>
  width?: number
  height?: number
  scale?: number
  centerY?: number
}): string {
  const width = options.width ?? 900
  const height = options.height ?? 340
  const scale = options.scale ?? 14
  const centerY = options.centerY ?? 185
  const light = [0.35, -0.55, 0.76]

  const panelMarkup = options.panels.map((panel) => {
    const faces = panel.geometries
      .flatMap((geometry) =>
        jscad.geometries.geom3.toPolygons(geometry).map((polygon) => {
          const plane = jscad.geometries.poly3.plane(polygon)
          const rawColor = polygon.color ?? geometry.color
          const shade =
            0.72 +
            0.28 *
              Math.max(
                0,
                plane[0] * light[0]! +
                  plane[1] * light[1]! +
                  plane[2] * light[2]!,
              )
          const baseRgb = rawColor
            ? [rawColor[0] ?? 0, rawColor[1] ?? 0, rawColor[2] ?? 0]
            : [0.72, 0.74, 0.77]
          const fill = `rgb(${baseRgb
            .map((ch) => Math.min(255, Math.round(ch * shade * 255)))
            .join(",")})`
          const depth =
            polygon.vertices.reduce((sum, [x, y, z]) => sum + x + y + z, 0) /
            polygon.vertices.length
          const points = polygon.vertices
            .map(
              ([x, y, z]) =>
                `${(panel.centerX + scale * (x - y)).toFixed(2)},${(centerY + scale * 0.5 * (x + y) - scale * 1.25 * z).toFixed(2)}`,
            )
            .join(" ")
          return {
            depth,
            markup: `<polygon points="${points}" fill="${fill}" stroke="#334155" stroke-width="0.8" stroke-linejoin="round"/>`,
          }
        }),
      )
      .sort((left, right) => left.depth - right.depth)
      .map((entry) => entry.markup)
      .join("\n")
    return faces
  })

  const divider =
    options.panels.length === 2
      ? `<line x1="${(width / 2).toFixed(0)}" y1="24" x2="${(width / 2).toFixed(0)}" y2="${(height - 24).toFixed(0)}" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="6 4"/>\n`
      : ""

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n<rect width="${width}" height="${height}" fill="#f8fafc"/>\n${divider}${panelMarkup.join("\n")}\n</svg>\n`
}
