import * as T from 'three'

// One shared atlas per facade style keeps the window count independent of draw calls.
export function facade(night: boolean, variant: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const c = canvas.getContext('2d')!
  c.fillStyle = night
    ? ['#172a4c', '#293351', '#203452'][variant]
    : ['#f4e9d9', '#cbd9df', '#f5f5f3'][variant]
  c.fillRect(0, 0, 512, 768)
  for (let floor = 0; floor < 9; floor++) {
    const y = 12 + floor * 84
    c.fillStyle = night ? '#41527a' : '#abbcc3'
    c.fillRect(0, y - 8, 512, 5)
    for (let col = 0; col < 6; col++) {
      const x = col * 83 + 12,
        seed = (floor * 41 + col * 13 + variant * 19) % 17
      const lit = night && seed < 8
      const shade = c.createLinearGradient(0, y, 0, y + 60)
      shade.addColorStop(
        0,
        lit ? (seed < 5 ? '#ffe1a3' : '#fdf1d3') : night ? '#071734' : '#416786',
      )
      shade.addColorStop(1, lit ? '#dc8a43' : night ? '#123564' : '#a4c4cd')
      c.fillStyle = shade
      c.fillRect(x, y, variant === 1 ? 79 : 67, 58)
      c.fillStyle = lit ? '#91633c' : '#41576c'
      c.fillRect(x + 33, y, 3, 58)
      c.fillRect(x, y + 16, 67, 3)
      if (lit && seed % 2 === 0) c.fillRect(x + 4, y + 43, 13, 15)
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return night
    ? new T.MeshBasicMaterial({ map: tex })
    : new T.MeshStandardMaterial({ map: tex, roughness: 0.66 })
}

export function headlights() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const c = canvas.getContext('2d')!
  const g = c.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, 'rgba(255,250,208,0)')
  g.addColorStop(0.63, 'rgba(255,250,208,.23)')
  g.addColorStop(1, 'rgba(255,250,208,.75)')
  c.fillStyle = g
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(128, 0)
  c.lineTo(69, 256)
  c.lineTo(59, 256)
  c.fill()
  const geo = new T.PlaneGeometry(5.5, 14)
  geo.rotateX(-Math.PI / 2)
  // The top of the texture points away from the car, along its positive Z axis.
  geo.rotateY(Math.PI)
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
}

export function lightCar(group: T.Group, beam: T.Mesh, front: number) {
  for (const side of [-1, 1]) {
    const light = beam.clone()
    light.position.set(side * 0.61, 0.16, front + 7)
    group.add(light)
  }
}

export function releaseScene(scene: T.Scene) {
  const geometries = new Set<T.BufferGeometry>(),
    mats = new Set<T.Material>()
  scene.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      geometries.add(obj.geometry)
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
      materials.forEach((m) => mats.add(m))
    }
  })
  geometries.forEach((g) => g.dispose())
  mats.forEach((m) => {
    if ('map' in m && m.map instanceof T.Texture) m.map.dispose()
    m.dispose()
  })
}
