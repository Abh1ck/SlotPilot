import { buildScenery } from './roadScenery'
import { buildTrafficMesh, buildPedestrian, buildUserCar, type TrafficKind } from './roadActors'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { headlights, lightCar, releaseScene } from './streetDetails'
import type { Point } from '../types'
import { samplePath, toLocalPath } from '../utils/roadWorld'

export type SimCameraMode = 'chase' | 'driver' | 'free' | 'walk'
export type EnvMode = 'day' | 'night'
export type TrafficDensity = 'off' | 'low' | 'medium' | 'high'
export type QualityMode = 'auto' | 'low' | 'medium' | 'high' | 'ultra'

type Props = {
  path: Point[]
  fraction: number
  mode: 'drive' | 'walk' | 'return'
  cameraMode: SimCameraMode
  env: EnvMode
  trafficDensity: TrafficDensity
  quality: QualityMode
  moving: boolean
  speedKmh: number
  preview?: boolean
}

export function RoadSimulator({
  path,
  fraction,
  mode,
  cameraMode,
  env,
  trafficDensity,
  quality,
  moving,
  speedKmh,
  preview = false,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({ fraction, cameraMode, moving, speedKmh, mode })
  useEffect(() => {
    stateRef.current = { fraction, cameraMode, moving, speedKmh, mode }
  }, [fraction, cameraMode, moving, speedKmh, mode])

  useEffect(() => {
    const container = hostRef.current
    if (!container || path.length < 2) return

    const night = env === 'night'
    const lowQ = quality === 'low'
    const pts = toLocalPath(path)
    const totalDist = pts[pts.length - 1]?.dist ?? 0
    if (!totalDist) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(night ? 0x071120 : 0xbae6fd)
    scene.fog = new THREE.Fog(night ? 0x071120 : 0xbae6fd, 40, lowQ ? 120 : 190)

    const camera = new THREE.PerspectiveCamera(
      60,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.2,
      260,
    )

    const renderer = new THREE.WebGLRenderer({
      antialias: !lowQ,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(lowQ ? 1 : Math.min(window.devicePixelRatio, 1.75))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = false
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    buildScenery(scene, pts, mode, night, lowQ)
    const beam = night ? headlights() : null
    // Low-cost contact shadows ground actors without a city-wide shadow pass.
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x061422,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    })
    const disk = new THREE.CircleGeometry(1, 18)
    function shadow(actor: THREE.Group, w: number, l: number, h: number) {
      const mesh = new THREE.Mesh(disk, shadowMat)
      mesh.rotation.x = -Math.PI / 2
      mesh.scale.set(w, l, 1)
      mesh.position.y = h
      actor.add(mesh)
    }
    // User actor
    const userCar = buildUserCar(night)
    const userPed = buildPedestrian()
    shadow(userCar.group, 1.1, 2.32, 0.06)
    shadow(userPed.group, 0.34, 0.23, 0.005)
    if (beam) lightCar(userCar.group, beam, 2.2)
    scene.add(userCar.group)
    scene.add(userPed.group)

    // Simulated traffic (Indian left-hand traffic: left = forward, right = oncoming)
    const densityMap: Record<TrafficDensity, number> = { off: 0, low: 4, medium: 8, high: 14 }
    const count = lowQ ? Math.min(3, densityMap[trafficDensity]) : densityMap[trafficDensity]
    const kinds: TrafficKind[] = [
      'auto',
      'auto',
      'moto',
      'bus',
      'sedan',
      'moto',
      'suv',
      'hatchback',
    ]
    const trafficActors = Array.from({ length: count }, (_, idx) => {
      const kind = kinds[idx % kinds.length]
      const mesh = buildTrafficMesh(kind, night)
      if (beam)
        lightCar(
          mesh,
          beam,
          kind === 'bus' ? 4.1 : kind === 'auto' ? 1.2 : kind === 'moto' ? 0.91 : 2.1,
        )
      shadow(
        mesh,
        kind === 'moto' ? 0.38 : kind === 'auto' ? 0.79 : 1.08,
        kind === 'bus' ? 4.2 : kind === 'auto' ? 1.36 : kind === 'moto' ? 1 : 2.15,
        0.06,
      )
      scene.add(mesh)
      const oncoming = idx % 2 === 1
      return {
        mesh,
        dist: (24 + idx * 16) % totalDist,
        speed: (oncoming ? -1 : 1) * (5 + (idx % 4) * 2.2),
        laneOffset: oncoming ? -2.3 : 2.3,
        oncoming,
      }
    })

    const onResize = () => {
      if (!container) return
      camera.aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight)
      const width = container.clientWidth,
        height = container.clientHeight
      if (width && height)
        camera.setViewOffset(
          width,
          height,
          width < 800 ? 0 : -width * 0.09,
          width < 800 ? height * 0.16 : 0,
          width,
          height,
        )
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    onResize()
    const observer = new ResizeObserver(onResize)
    observer.observe(container)

    let raf = 0
    let lastT = performance.now()
    let walkPhase = 0
    let travelled = 0
    const walkers = Array.from({ length: trafficDensity === 'off' ? 0 : lowQ ? 2 : 6 }, (_, i) => {
      const person = buildPedestrian(i + 1)
      shadow(person.group, 0.31, 0.21, 0.005)
      scene.add(person.group)
      return { ...person, dist: 10 + i * 16, side: i % 2 ? 1 : -1 }
    })
    const camPos = new THREE.Vector3()
    const camLook = new THREE.Vector3()
    let camInit = false
    const animate = (now: number) => {
      const dt = Math.min(0.1, (now - lastT) / 1000)
      lastT = now
      const st = stateRef.current
      const isDrive = st.mode === 'drive'
      userCar.group.visible = isDrive && st.cameraMode !== 'driver'
      userPed.group.visible = !isDrive

      if (st.moving) {
        travelled += (dt * st.speedKmh) / 3.6
        walkPhase += dt * 7
      }
      const curDist = preview ? travelled % totalDist : st.fraction * totalDist
      walkers.forEach((w, i) => {
        if (st.moving) w.dist = (w.dist + totalDist + dt * w.side * 1.25) % totalDist
        if (w.dist < curDist - 10 || w.dist > curDist + 160) w.dist = curDist + 20 + i * 20
        w.group.visible = w.dist < totalDist
        const p = samplePath(pts, w.dist)
        w.group.position.set(
          p.x + Math.cos(p.yaw) * w.side * 6.8,
          0.15,
          p.z - Math.sin(p.yaw) * w.side * 6.8,
        )
        w.group.rotation.y = p.yaw + (w.side === 1 ? 0 : Math.PI)
        w.stride(walkPhase + i)
      })
      const pose = samplePath(pts, curDist)
      // Positive local X is left when looking along positive Z.
      const latOffset = isDrive ? 2.3 : 6.2
      const ux = pose.x + Math.cos(pose.yaw) * latOffset
      const uz = pose.z - Math.sin(pose.yaw) * latOffset

      if (isDrive) {
        userCar.group.position.set(ux, 0, uz)
        userCar.group.rotation.y = pose.yaw
        if (st.moving) {
          for (const w of userCar.wheels) w.rotation.x += dt * Math.max(2, st.speedKmh * 0.35)
        }
      } else {
        userPed.group.position.set(ux, 0.15, uz)
        userPed.group.rotation.y = pose.yaw
        userPed.stride(walkPhase)
      }

      // Move simulated traffic
      const occupied: THREE.Vector3[] = isDrive ? [userCar.group.position] : []
      for (const [idx, t] of trafficActors.entries()) {
        if (st.moving) t.dist = (t.dist + t.speed * dt + totalDist) % totalDist
        // Reuse distant models ahead of the camera, never in the driver’s lane nearby.
        const gap = t.dist - curDist
        if (gap < -12 || gap > 185 || (!t.oncoming && gap < 13)) t.dist = curDist + 36 + idx * 20
        t.mesh.visible = t.dist < totalDist
        const tp = samplePath(pts, t.dist)
        t.mesh.position.set(
          tp.x + Math.cos(tp.yaw) * t.laneOffset,
          0,
          tp.z - Math.sin(tp.yaw) * t.laneOffset,
        )
        if (
          occupied.some(
            (p) =>
              p.distanceToSquared(t.mesh.position) < 49 &&
              Math.abs(
                (p.x - t.mesh.position.x) * Math.cos(tp.yaw) -
                  (p.z - t.mesh.position.z) * Math.sin(tp.yaw),
              ) < 2.6,
          )
        )
          t.mesh.visible = false
        if (t.mesh.visible) occupied.push(t.mesh.position)
        t.mesh.rotation.y = t.oncoming ? tp.yaw + Math.PI : tp.yaw
      }

      // Damped camera positioning
      const sinY = Math.sin(pose.yaw)
      const cosY = Math.cos(pose.yaw)
      const targetPos = new THREE.Vector3()
      const targetLook = new THREE.Vector3()
      if (st.cameraMode === 'driver') {
        targetPos.set(ux + sinY * 0.4, 1.38, uz + cosY * 0.4)
        targetLook.set(ux + sinY * 26, 1.25, uz + cosY * 26)
      } else if (st.cameraMode === 'walk') {
        targetPos.set(ux - sinY * 4.6, 2.35, uz - cosY * 4.6)
        targetLook.set(ux + sinY * 7, 0.3, uz + cosY * 7)
      } else if (st.cameraMode === 'free') {
        targetPos.set(ux - sinY * 14, 12, uz - cosY * 14)
        targetLook.set(ux + sinY * 10, 0.5, uz + cosY * 10)
      } else {
        // Chase Camera (default): 6.5m behind, 3.0m above
        targetPos.set(ux - sinY * 9, 4, uz - cosY * 9)
        targetLook.set(ux + sinY * 10, 0, uz + cosY * 10)
      }
      if (!camInit) {
        camPos.copy(targetPos)
        camLook.copy(targetLook)
        camInit = true
      } else {
        const alpha = camPos.distanceTo(targetPos) > 14 ? 1 : 1 - Math.exp(-14 * dt)
        camPos.lerp(targetPos, alpha)
        camLook.lerp(targetLook, alpha)
      }
      camera.position.copy(camPos)
      camera.lookAt(camLook)

      renderer.render(scene, camera)
      raf = requestAnimationFrame(animate)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      releaseScene(scene)
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [path, env, trafficDensity, quality, mode, preview])

  return <div ref={hostRef} className="roadSimCanvas" aria-label="Road-level 3D simulation" />
}
