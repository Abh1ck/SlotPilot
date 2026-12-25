import * as THREE from 'three'
import { facade } from './streetDetails'
import { isPointClearOfRoad, samplePath, type LocalPt } from '../utils/roadWorld'
export function buildScenery(
  scene: THREE.Scene,
  pts: LocalPt[],
  mode: 'drive' | 'walk' | 'return',
  night: boolean,
  lowQ: boolean,
) {
  const totalDist = pts[pts.length - 1].dist
  // Lighting
  const hemi = new THREE.HemisphereLight(
    night ? 0xabc9ff : 0xf1faff,
    night ? 0x465674 : 0x87969e,
    night ? 1.6 : 2.1,
  )
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(night ? 0x60a5fa : 0xfffbeb, night ? 1.1 : 2.0)
  sun.position.set(40, 70, 30)
  scene.add(sun)

  // Ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000),
    new THREE.MeshStandardMaterial({ color: night ? 0x0b1322 : 0xd1d5db, roughness: 0.95 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.15
  ground.renderOrder = -2
  ground.material.depthWrite = false
  scene.add(ground)

  // Road segments, sidewalks, markings, streetlights & buildings along route
  const roadMat = new THREE.MeshStandardMaterial({
    color: night ? 0x1e293b : 0x334155,
    roughness: 0.85,
  })
  const walkMat = new THREE.MeshStandardMaterial({
    color: night ? 0x334155 : 0x94a3b8,
    roughness: 0.9,
  })
  const lineMat = new THREE.MeshBasicMaterial({ color: night ? 0xfacc15 : 0xfef08a })
  const fronts = [0, 1, 2].map((i) => facade(night, i))
  const roof = new THREE.MeshStandardMaterial({ color: night ? 0x293654 : 0xd2d9e1 })
  const glass = fronts.map((f) => [f, f, roof, roof, f, f])
  const trunk = new THREE.MeshStandardMaterial({ color: 0x624634 })
  const leaves = new THREE.MeshStandardMaterial({ color: night ? 0x205654 : 0x488960 })

  // Join successive cross sections so curves have no holes between blocks.
  const strip = (left: number, right: number, height: number, mat: THREE.Material) => {
    // Short sections keep frustum culling local on long city routes.
    mat.side = THREE.DoubleSide
    for (let start = -16; start < totalDist; start += 128) {
      const vertices: number[] = [],
        indices: number[] = []
      const end = Math.min(start + 128, totalDist)
      for (let d = start; d <= Math.ceil(end); d++) {
        const pt = samplePath(pts, Math.min(d, end))
        const approach = Math.min(d, 0)
        const sin = Math.sin(pt.yaw),
          cos = Math.cos(pt.yaw)
        for (const edge of [left, right])
          vertices.push(
            pt.x + cos * edge + sin * approach,
            height,
            pt.z - sin * edge + cos * approach,
          )
        const j = (d - start) * 2
        if (j) indices.push(j - 2, j, j - 1, j - 1, j, j + 1)
      }
      const geom = new THREE.BufferGeometry()
      geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
      geom.setIndex(indices)
      geom.computeVertexNormals()
      scene.add(new THREE.Mesh(geom, mat))
    }
  }
  strip(-5, 5, 0.02, roadMat)
  strip(-7.8, -5, 0.1, walkMat)
  strip(5, 7.8, 0.1, walkMat)
  const lane = mode === 'drive' ? 2.3 : 6.2
  strip(
    lane - 0.46,
    lane + 0.46,
    mode === 'drive' ? 0.045 : 0.12,
    new THREE.MeshBasicMaterial({ color: night ? 0x38bdf8 : 0x2563eb }),
  )
  // A second row of towers closes the skyline beyond intersections.
  const stepM = 10
  for (let d = 0; d < totalDist; d += stepM) {
    const a = samplePath(pts, d)
    const b = samplePath(pts, Math.min(totalDist, d + stepM))
    const segLen = Math.max(1, Math.hypot(b.x - a.x, b.z - a.z))
    const mx = (a.x + b.x) / 2
    const mz = (a.z + b.z) / 2
    const yaw = Math.atan2(b.x - a.x, b.z - a.z)

    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, segLen * 0.5), lineMat)
    dash.position.set(mx, 0.01, mz)
    dash.rotation.y = yaw
    scene.add(dash)

    // Buildings and streetlights every 20m, strictly outside road exclusion zone
    if (Math.floor(d / stepM) % 2 === 0) {
      for (const side of [-1, 1]) {
        const bx = mx + Math.cos(yaw) * side * 20
        const bz = mz - Math.sin(yaw) * side * 20
        if (isPointClearOfRoad(bx, bz, pts, 17)) {
          const bh = 8 + ((Math.floor(d + (side > 0 ? 7 : 3)) * 13) % 18)
          const bldg = new THREE.Mesh(
            new THREE.BoxGeometry(13, bh + 6, 17),
            glass[(d / stepM + side + 3) % 3],
          )
          bldg.position.set(bx, (bh + 6) / 2, bz)
          bldg.rotation.y = yaw
          scene.add(bldg)
          if (!lowQ && d % 40 === 0) {
            const tower = new THREE.Mesh(
              new THREE.BoxGeometry(28, bh + 27, 34),
              glass[(d / 40) % 3],
            )
            tower.position.set(
              bx + Math.cos(yaw) * side * 29,
              (bh + 27) / 2,
              bz - Math.sin(yaw) * side * 29,
            )
            tower.rotation.y = yaw
            if (isPointClearOfRoad(tower.position.x, tower.position.z, pts, 30)) scene.add(tower)
          }
          if (!lowQ) {
            const tree = new THREE.Group()
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 3, 6), trunk)
            stem.position.y = 1.5
            const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), leaves)
            crown.position.y = 4.4
            tree.add(stem, crown)
            tree.position.set(mx + Math.cos(yaw) * side * 10, 0, mz - Math.sin(yaw) * side * 10)
            if (isPointClearOfRoad(tree.position.x, tree.position.z, pts, 8)) scene.add(tree)
          }
        }

        if (night && Math.floor(d / stepM) % 4 === 0) {
          const lx = mx + Math.cos(yaw) * side * 5.6
          const lz = mz - Math.sin(yaw) * side * 5.6
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.1, 4.5, 6),
            new THREE.MeshBasicMaterial({ color: 0x64748b }),
          )
          pole.position.set(lx, 2.25, lz)
          scene.add(pole)
          const lamp = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xfef08a }),
          )
          lamp.position.set(lx, 4.6, lz)
          scene.add(lamp)
        }
      }
    }
  }
}
