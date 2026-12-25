import type { ImmersiveView } from '@mapplsworld/immersive'

// Project simulated headlight pools onto the road surface in the SDK camera.
export function drawBeams(canvas: HTMLCanvasElement, view: ImmersiveView, enabled: boolean) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const ctx = canvas.getContext('2d')
  if (!ctx || !w || !h) return
  ctx.clearRect(0, 0, w, h)
  if (!enabled) return
  ctx.globalCompositeOperation = 'lighter'
  for (const car of view.getGameVehicles()) {
    const heading = (car.heading * Math.PI) / 180
    const sin = Math.sin(heading),
      cos = Math.cos(heading)
    function project(forward: number, side: number) {
      const lng =
        car.lng + (forward * sin + side * cos) / (111195 * Math.cos((car.lat * Math.PI) / 180))
      const lat = car.lat + (forward * cos - side * sin) / 111195
      const altitudeM = view.lineGroundAt(lng, lat) + 0.15
      return view.worldToScreen({ lng, lat, altitudeM })
    }
    for (const side of [-0.58, 0.58]) {
      const start = project(2.1, side)
      const end = project(14, side)
      const left = project(14, side - 2.3),
        right = project(14, side + 2.3)
      if (
        !start.visible ||
        !end.visible ||
        ![start, end, left, right].every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
      )
        continue
      const gradient = ctx.createLinearGradient(start.x, start.y, end.x, end.y)
      gradient.addColorStop(0, 'rgba(255,244,185,.54)')
      gradient.addColorStop(1, 'rgba(255,247,211,0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.moveTo(start.x, start.y)
      ctx.lineTo(left.x, left.y)
      ctx.lineTo(right.x, right.y)
      ctx.closePath()
      ctx.fill()
    }
  }
}
