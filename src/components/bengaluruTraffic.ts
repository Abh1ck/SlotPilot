import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake the small painted parts into one vertex-coloured mesh per vehicle.
export function localVehicle(kind: 'auto' | 'moto' | 'bus', night: boolean) {
  const group = new T.Group()
  const parts: T.BufferGeometry[] = []
  const black = 0x142028,
    glass = 0x315468,
    green = 0x008447,
    yellow = 0xffc426
  function part(geo: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const g = geo.index ? geo.toNonIndexed() : geo
    const c = new T.Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g.translate(x, y, z))
  }
  function box(
    color: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0,
  ) {
    part(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), color, x, y, z)
  }
  function wheel(x: number, z: number, r = 0.25) {
    for (const [radius, width, color] of [
      [r, 0.16, black],
      [r * 0.56, 0.18, 0xa0abb0],
      [r * 0.25, 0.19, 0x46515a],
    ]) {
      part(new T.CylinderGeometry(radius, radius, width, 14).rotateZ(Math.PI / 2), color, x, r, z)
    }
  }
  const front = kind === 'auto' ? 1.2 : kind === 'bus' ? 4.1 : 0.91
  if (kind === 'auto') {
    box(green, 1.36, 0.64, 2.26, 0, 0.62, 0, 0.15)
    box(black, 1.4, 0.09, 2.15, 0, 0.42, 0)
    box(yellow, 1.38, 0.08, 2.15, 0, 0.88, 0)
    box(yellow, 1.44, 0.24, 2.24, 0, 1.66, 0, 0.11)
    box(yellow, 1.36, 0.78, 0.14, 0, 1.26, -1.02, 0.06)
    box(black, 0.99, 0.43, 0.05, 0, 1.27, -1.1, 0.04)
    box(glass, 0.9, 0.35, 0.05, 0, 1.27, -1.13, 0.04)
    box(glass, 1.16, 0.65, 0.08, 0, 1.23, 1.01, 0.04)
    box(black, 1.12, 0.35, 0.28, 0, 1.05, -0.67, 0.07)
    box(0x263653, 0.5, 0.45, 0.3, 0, 1.11, 0.44, 0.1)
    part(new T.SphereGeometry(0.14, 10, 8), 0x915d40, 0, 1.41, 0.44)
    for (const side of [-1, 1]) {
      wheel(side * 0.62, -0.73)
      for (const z of [-0.95, 0.1, 1]) box(black, 0.065, 0.72, 0.065, side * 0.61, 1.24, z)
      box(black, 0.13, 0.16, 0.09, side * 0.72, 1.3, 0.88, 0.04)
      box(green, 0.23, 0.28, 0.12, side * 0.48, 0.71, 1.09, 0.06)
    }
    wheel(0, 1.01)
    box(green, 0.36, 0.15, 0.57, 0, 0.54, 1.04, 0.07)
    box(yellow, 0.48, 0.14, 0.05, 0, 0.63, -1.15)
    for (let i = 0; i < 4; i++) box(black, 0.58, 0.02, 0.03, 0, 0.74 + i * 0.038, -1.14)
  } else if (kind === 'moto') {
    wheel(0, 0.64, 0.29)
    wheel(0, -0.64, 0.29)
    box(0x0869af, 0.39, 0.4, 1.22, 0, 0.56, 0, 0.13)
    box(black, 0.39, 0.13, 0.81, 0, 0.81, -0.21, 0.06)
    box(black, 0.12, 0.67, 0.1, 0, 0.73, 0.62)
    box(black, 0.74, 0.06, 0.06, 0, 1.05, 0.61)
    box(0xc54432, 0.45, 0.6, 0.31, 0, 1.14, -0.11, 0.11)
    part(new T.SphereGeometry(0.21, 12, 9), black, 0, 1.59, -0.07)
    box(glass, 0.36, 0.15, 0.17, 0, 1.59, 0.05, 0.05)
    for (const side of [-1, 1]) {
      box(0x1d3752, 0.16, 0.5, 0.22, side * 0.22, 0.64, 0.12, 0.06)
      box(0xc54432, 0.13, 0.13, 0.64, side * 0.24, 1.2, 0.19, 0.05)
    }
  } else {
    box(0xf1f5fa, 2.35, 2.55, 8.2, 0, 1.65, 0, 0.15)
    box(0x1261ae, 2.38, 0.8, 8.22, 0, 0.84, 0, 0.1)
    box(0x65c6e1, 2.39, 0.14, 8.23, 0, 1.32, 0)
    for (const side of [-1, 1]) {
      for (const z of [-2.55, 2.55]) wheel(side * 1.1, z, 0.46)
      for (let i = 0; i < 8; i++) box(glass, 0.045, 1, 0.89, 1.17 * side, 2.04, i - 3.5)
      box(glass, 2.17, 1.06, 0.06, 0, 2, 4.1 * side)
      box(black, 1.72, 0.26, 0.06, 0, 2.7, 4.1 * side)
      box(0xffb728, 1.09, 0.08, 0.06, 0, 2.7, 4.14 * side)
    }
  }
  group.add(
    new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61 }),
    ),
  )
  parts.forEach((p) => p.dispose())
  for (const side of kind === 'moto' ? [0] : [-1, 1]) {
    for (const dir of [-1, 1]) {
      const lamp = new T.Mesh(
        new T.BoxGeometry(0.17, 0.12, 0.06),
        new T.MeshBasicMaterial({ color: dir === 1 ? (night ? 0xfff6c2 : 0xdfeaf6) : 0xff3434 }),
      )
      lamp.position.set(
        side * (kind === 'auto' ? 0.48 : 0.94),
        kind === 'moto' ? 0.88 : 0.71,
        dir * front,
      )
      group.add(lamp)
    }
  }
  return group
}
