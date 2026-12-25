import { drawBeams } from '../src/utils/headlights.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  followDistance,
  followHeading,
  cameraRange,
  reserveSpace,
  streetPose,
  solarMode,
  isPointClearOfRoad,
  samplePath,
  toLocalPath,
} from '../src/utils/roadWorld.ts'

test('toLocalPath converts lat/lng to metric local coordinates', () => {
  const pts = toLocalPath([
    { lat: 12.9716, lng: 77.5946 },
    { lat: 12.9725, lng: 77.5946 },
  ])
  assert.equal(pts.length, 2)
  assert.equal(pts[0].dist, 0)
  assert.ok(pts[1].dist > 90 && pts[1].dist < 110)
})

test('samplePath interpolates smoothly and clamps endpoints', () => {
  const pts = toLocalPath([
    { lat: 12.9716, lng: 77.5946 },
    { lat: 12.9726, lng: 77.5946 },
  ])
  const mid = samplePath(pts, pts[1].dist / 2)
  assert.ok(Math.abs(mid.z - pts[1].z / 2) < 0.01)
  const end = samplePath(pts, pts[1].dist + 500)
  assert.equal(end.z, pts[1].z)
})

test('isPointClearOfRoad enforces road exclusion zone', () => {
  const pts = toLocalPath([
    { lat: 12.9716, lng: 77.5946 },
    { lat: 12.9726, lng: 77.5946 },
  ])
  assert.equal(isPointClearOfRoad(0, pts[1].z / 2, pts, 17), false)
  assert.equal(isPointClearOfRoad(10, pts[1].z / 2, pts, 17), false)
  assert.equal(isPointClearOfRoad(20, pts[1].z / 2, pts, 17), true)
})

test('Mappls actors follow geographic bearings and metre offsets', () => {
  const route = [
    { lat: 12.97, lng: 77.59 },
    { lat: 12.971, lng: 77.59 },
  ]
  const pts = toLocalPath(route)
  const pose = streetPose(route[0], pts, pts[1].dist / 2, 3)
  assert.equal(pose.heading, 0)
  assert.ok(Math.abs(pose.position.lat - 12.9705) < 1e-7)
  assert.ok(pose.position.lng > route[0].lng)
  const reverse = toLocalPath([...route].reverse())
  assert.equal(streetPose(route[1], reverse, 10).heading, 180)
})
test('automatic lighting observes the IST day boundary and manual override', () => {
  const at = Date.parse('2026-12-23T12:30:00Z')
  assert.equal(solarMode('auto', at - 1), 'day')
  assert.equal(solarMode('auto', at), 'night')
  assert.equal(solarMode('day', at), 'day')
  assert.equal(solarMode('auto', at + 12 * 3600000), 'day')
})

test('headlight beams follow the vehicle at night and clear during the day', () => {
  let fills = 0
  const ctx = {
    clearRect() {
      fills = 0
    },
    createLinearGradient() {
      return { addColorStop() {} }
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {
      fills++
    },
  }
  const canvas = { clientWidth: 400, clientHeight: 300, getContext: () => ctx }
  const view = {
    getGameVehicles: () => [{ lat: 12.97, lng: 77.59, heading: 0 }],
    lineGroundAt: () => 920,
    worldToScreen: ({ lat, lng }) => ({ x: lng, y: lat, visible: true }),
  }
  drawBeams(canvas, view, true)
  assert.equal(fills, 2)
  drawBeams(canvas, view, false)
  assert.equal(fills, 0)
})

test('reject actors too close to the car, station or another figure in metres or pixels', () => {
  const occupied = []
  const actor = (lat, x, visible = true) => ({
    position: { lat, lng: 77.59 },
    radius: 2,
    screen: { x, y: 250, visible },
    pixels: 25,
  })
  assert.equal(reserveSpace(occupied, actor(12.97, 80)), true)
  assert.equal(reserveSpace(occupied, actor(12.97001, 250)), false)
  assert.equal(reserveSpace(occupied, actor(12.971, 95)), false)
  assert.equal(reserveSpace(occupied, actor(12.971, 230)), true)
  assert.equal(reserveSpace(occupied, actor(12.972, 230, false)), true)
  assert.equal(occupied.length, 3)
})

test('camera moves smoothly through north and follows the same arc at different rates', () => {
  const heading = followHeading(358, 2, 0.1)
  assert.ok(heading > 358 || heading < 2)
  assert.ok(Math.abs(followHeading(heading, 2, 0.1) - followHeading(358, 2, 0.2)) < 1e-7)
  const pose = followDistance(10, 15, 0.05)
  assert.ok(pose > 10 && pose < 15)
  assert.ok(Math.abs(followDistance(pose, 15, 0.05) - followDistance(10, 15, 0.1)) < 1e-7)
  assert.equal(followDistance(80, 0, 0.05), 0)
  assert.equal(followDistance(80, 115, 0.05), 115)
  assert.ok(cameraRange(false, true) > cameraRange(false, false))
  assert.ok(cameraRange(true, true) > cameraRange(true, false))
})
test('route samples stay on the correct segment after a seek or duplicate point', () => {
  const pts = toLocalPath([
    { lng: 77, lat: 12 },
    { lng: 77, lat: 12 },
    { lng: 77.001, lat: 12 },
    { lng: 77.002, lat: 12 },
  ])
  assert.equal(samplePath(pts, 0).x, 0)
  assert.ok(Math.abs(samplePath(pts, 150).x - 150) < 1e-5)
  assert.equal(samplePath(pts, 1e4).x, pts.at(-1).x)
})
