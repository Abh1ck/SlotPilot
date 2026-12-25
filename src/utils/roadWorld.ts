import type { Point } from '../types'

export type LocalPt = { x: number; z: number; dist: number; yaw: number }

export function toLocalPath(path: Point[]): LocalPt[] {
  if (path.length < 2) return []
  const origin = path[0]
  const cosLat = Math.cos((origin.lat * Math.PI) / 180)
  const R = 6371000
  const pts: LocalPt[] = []
  let cum = 0
  for (let i = 0; i < path.length; i++) {
    const p = path[i]
    const x = ((p.lng - origin.lng) * Math.PI * R * cosLat) / 180
    const z = -((p.lat - origin.lat) * Math.PI * R) / 180
    if (i > 0) {
      cum += Math.hypot(x - pts[i - 1].x, z - pts[i - 1].z)
    }
    pts.push({ x, z, dist: cum, yaw: 0 })
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    pts[i].yaw = Math.atan2(b.x - a.x, b.z - a.z)
  }
  return pts
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (diff < -Math.PI) diff += Math.PI * 2
  return a + diff * t
}

export function samplePath(pts: LocalPt[], dist: number): { x: number; z: number; yaw: number } {
  if (!pts.length) return { x: 0, z: 0, yaw: 0 }
  const total = pts[pts.length - 1].dist
  const d = Math.max(0, Math.min(total, dist))
  if (pts.length === 1) return { x: pts[0].x, z: pts[0].z, yaw: pts[0].yaw }
  let lo = 1,
    hi = pts.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (pts[mid].dist < d) lo = mid + 1
    else hi = mid
  }
  const a = pts[lo - 1],
    b = pts[lo]
  const t = (d - a.dist) / Math.max(0.001, b.dist - a.dist)
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: lerpAngle(a.yaw, b.yaw, t) }
}

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax
  const dz = bz - az
  const lenSq = dx * dx + dz * dz
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az)
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq))
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}

export function isPointClearOfRoad(
  x: number,
  z: number,
  pts: LocalPt[],
  minClearanceM = 17,
): boolean {
  for (let i = 1; i < pts.length; i++) {
    if (pointToSegmentDist(x, z, pts[i - 1].x, pts[i - 1].z, pts[i].x, pts[i].z) < minClearanceM) {
      return false
    }
  }
  return true
}

export function streetPose(origin: Point, pts: LocalPt[], distance: number, right = 0) {
  const { x, z, yaw } = samplePath(pts, distance)
  const deg = 180 / (Math.PI * 6371000)
  return {
    position: {
      lat: origin.lat - (z + right * Math.sin(yaw)) * deg,
      lng:
        origin.lng + ((x - right * Math.cos(yaw)) * deg) / Math.cos((origin.lat * Math.PI) / 180),
    },
    heading: (540 - (yaw * 180) / Math.PI) % 360,
  }
}
export function solarMode(preference: 'day' | 'night' | 'auto', now = Date.now()) {
  if (preference !== 'auto') return preference
  const hour = new Date(now + 330 * 60000).getUTCHours()
  return hour >= 18 || hour < 6 ? 'night' : 'day'
}

// The camera target always has priority. Account for physical separation and
// the SDK's minimum on-screen figure size when the camera pulls back.
type Footprint = {
  position: Point
  radius: number
  screen: { x: number; y: number; visible: boolean }
  pixels: number
}
export function reserveSpace(used: Footprint[], next: Footprint) {
  for (const item of used) {
    const dx =
      (next.position.lng - item.position.lng) *
      111195 *
      Math.cos((item.position.lat * Math.PI) / 180)
    const dy = (next.position.lat - item.position.lat) * 111195
    if (Math.hypot(dx, dy) < item.radius + next.radius) return false
    if (
      item.screen.visible &&
      next.screen.visible &&
      Math.hypot(item.screen.x - next.screen.x, item.screen.y - next.screen.y) <
        item.pixels + next.pixels
    )
      return false
  }
  used.push(next)
  return true
}

// Frame-independent filtering keeps the camera on the route through sharp turns
// and uneven progress updates. Large seeks must snap instead of flying across town.
export function followDistance(current: number, target: number, dt: number) {
  if (target < current || target - current > 24) return target
  return current + (target - current) * (1 - Math.exp(-dt * 12))
}

export function followHeading(current: number, target: number, dt: number) {
  const delta = ((target - current + 540) % 360) - 180
  return (current + delta * (1 - Math.exp(-dt * 6)) + 360) % 360
}

export function cameraRange(walking: boolean, limited: boolean) {
  return walking ? (limited ? 17 : 12) : limited ? 40 : 28
}
