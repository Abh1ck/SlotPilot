import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { localVehicle } from './bengaluruTraffic'
export function buildUserCar(night: boolean) {
  const group = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x06bda2,
    roughness: 0.35,
    metalness: 0.45,
  })
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    roughness: 0.3,
    metalness: 0.3,
  })
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x19374e,
    roughness: 0.15,
    metalness: 0.6,
    opacity: 0.85,
    transparent: true,
  })
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })

  const chassis = new THREE.Mesh(new RoundedBoxGeometry(1.95, 0.83, 4.35, 3, 0.21), bodyMat)
  chassis.position.y = 0.55
  chassis.castShadow = true
  group.add(chassis)

  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.2, 2.08, 3, 0.1), roofMat)
  cabin.position.set(0, 1.46, -0.15)
  cabin.castShadow = true
  group.add(cabin)

  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.72, 0.7, 2.62, 3, 0.29), glassMat)
  windshield.position.set(0, 1.1, -0.15)
  group.add(windshield)

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.14, 0.03),
    new THREE.MeshBasicMaterial({ color: 0xfff2bd }),
  )
  plate.position.set(0, 0.53, -2.19)
  const bumper = new THREE.Mesh(new RoundedBoxGeometry(1.73, 0.14, 0.15, 2, 0.06), wheelMat)
  bumper.position.set(0, 0.26, -2.1)
  group.add(plate, bumper)
  const wheels: THREE.Mesh[] = []
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14)
  wheelGeo.rotateZ(Math.PI / 2)
  for (const [wx, wz] of [
    [-0.95, 1.3],
    [0.95, 1.3],
    [-0.95, -1.3],
    [0.95, -1.3],
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat)
    w.position.set(wx, 0.36, wz)
    group.add(w)
    wheels.push(w)
  }

  const headMat = new THREE.MeshBasicMaterial({ color: night ? 0xfef9c3 : 0xfef08a })
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  for (const sx of [-0.65, 0.65]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), headMat)
    hl.position.set(sx, 0.58, 2.19)
    group.add(hl)
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), tailMat)
    tl.position.set(sx, 0.6, -2.19)
    group.add(tl)
  }

  if (night) {
    const spot = new THREE.SpotLight(0xfffbeb, 85, 45, Math.PI / 5, 0.5, 1.2)
    spot.position.set(0, 0.85, 2.0)
    spot.target.position.set(0, 0, 18)
    group.add(spot)
    group.add(spot.target)
  }

  return { group, wheels }
}

export type TrafficKind = 'hatchback' | 'sedan' | 'suv' | 'auto' | 'moto' | 'bus'

export function buildTrafficMesh(kind: TrafficKind, night: boolean) {
  const g = new THREE.Group()
  if (kind === 'auto' || kind === 'moto' || kind === 'bus') return localVehicle(kind, night)
  const specs: Record<typeof kind, { w: number; h: number; l: number; color: number }> = {
    hatchback: { w: 1.7, h: 1.35, l: 3.6, color: 0x64748b },
    sedan: { w: 1.8, h: 1.35, l: 4.3, color: 0x334155 },
    suv: { w: 1.95, h: 1.65, l: 4.5, color: 0x1e293b },
  }
  const s = specs[kind]
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(s.w, s.h * 0.63, s.l, 2, 0.16),
    new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.5 }),
  )
  body.position.y = s.h * 0.38
  g.add(body)
  const glass = new THREE.Mesh(
    new RoundedBoxGeometry(s.w * 0.87, s.h * 0.48, s.l * 0.62, 2, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x29455e }),
  )
  glass.position.y = s.h * 0.84
  g.add(glass)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.17, 10),
        new THREE.MeshBasicMaterial({ color: 0x121b26 }),
      )
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(x * s.w * 0.48, 0.32, z * s.l * 0.32)
      g.add(wheel)
    }

  if (night) {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(s.w * 0.7, 0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    )
    hl.position.set(0, s.h * 0.35, s.l / 2 + 0.03)
    g.add(hl)
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(s.w * 0.7, 0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    )
    tl.position.set(0, s.h * 0.35, -s.l / 2 - 0.03)
    g.add(tl)
  }
  return g
}

export function buildPedestrian(index = 0) {
  const g = new THREE.Group()
  const torso = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.68, 0.32, 2, 0.09),
    new THREE.MeshStandardMaterial({
      color: [0x14b8a6, 0xe85938, 0x3a66c5, 0xe8ac30, 0xa94271][index % 5],
    }),
  )
  torso.position.y = 1.1
  g.add(torso)
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshStandardMaterial({ color: [0xb66b45, 0x734124, 0xcc875c][index % 3] }),
  )
  head.position.y = 1.62
  g.add(head)
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.186, 14, 8, 0, Math.PI * 2, 0, 1.65),
    new THREE.MeshStandardMaterial({ color: 0x201c2b }),
  )
  hair.position.set(0, 1.66, 0)
  g.add(hair)
  const bag = new THREE.Mesh(
    new RoundedBoxGeometry(0.35, 0.48, 0.18, 2, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xff9135 }),
  )
  bag.position.set(0, 1.1, -0.2)
  if (index % 2 === 0) g.add(bag)
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.45, 4, 8), torso.material)
    arm.geometry.translate(0, -0.23, 0)
    arm.position.set(side * 0.28, 1.3, 0)
    g.add(arm)
    return arm
  })
  const pants = new THREE.MeshStandardMaterial({ color: index % 2 ? 0x29344d : 0x1f4660 })
  const shoes = new THREE.MeshStandardMaterial({ color: index % 2 ? 0x19232a : 0xe8efec })
  const legs = [-1, 1].map((side) => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.087, 0.23, 3, 8), pants)
    thigh.geometry.translate(0, -0.17, 0)
    thigh.position.set(side * 0.108, 0.79, 0)
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 3, 8), pants)
    shin.geometry.translate(0, -0.17, 0)
    shin.position.y = -0.35
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.11, 0.29, 1, 0.04), shoes)
    shoe.position.set(0, -0.37, 0.055)
    shin.add(shoe)
    thigh.add(shin)
    g.add(thigh)
    return { thigh, shin }
  })
  function stride(phase: number) {
    legs.forEach(({ thigh, shin }, i) => {
      const wave = Math.sin(phase + i * Math.PI)
      thigh.rotation.x = wave * 0.43 - 0.12
      shin.rotation.x = 0.1 + 0.68 * Math.max(0, Math.cos(phase + i * Math.PI))
      arms[i].rotation.x = -wave * 0.35
    })
    torso.position.y = 1.1 + 0.023 * Math.cos(phase * 2)
  }
  return { group: g, stride }
}
