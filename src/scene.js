// Dimensions are millimetres in catalog order (width, depth, height).
// The scene uses Three.js coordinates (width along X, vertical along Y).
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const teal = '#117e77'
const metal = '#c5c9ca'
const tau = 2 * Math.PI

function texture(w, h, draw, color = true) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  if (color) map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function layout(items, mode) {
  const span = Math.max(...items.flatMap((i) => i.dims))
  const unit = 10 ** Math.floor(Math.log10(span / 5))
  const step = unit * [1, 2, 2.5, 5, 10].find((k) => k * unit >= span / 5)
  const separate = items.length === 2 && mode === 'beside'
  const gap = separate ? span * 0.09 + (items[0].dims[1] + items[1].dims[1]) * 0.2 : 0
  const centers = separate
    ? [-(items[1].dims[0] + gap) / 2, (items[0].dims[0] + gap) / 2]
    : items.map(() => 0)
  const width = Math.max(...items.map((it, i) => Math.abs(centers[i]) * 2 + it.dims[0]))
  const height = Math.max(...items.map((i) => i.dims[2]))
  const depth = Math.max(...items.map((i) => i.dims[1]))
  return { centers, width, depth, height, span, step }
}

// Compute seams in 3D to avoid pinching them near the poles of the UV map.
function ballSurface(id) {
  const basketball = id === 'basketball'
  const tennis = id === 'tennis-ball'
  const w = 1024,
    h = w / 2
  const map = texture(w, h, (ctx) => {
    const img = ctx.createImageData(w, h)
    for (let v = 0; v < h; ++v) {
      const theta = (Math.PI * (v + 0.5)) / h
      const y = Math.cos(theta),
        r = Math.sin(theta)
      for (let u = 0; u < w; ++u) {
        const phi = (tau * (u + 0.5)) / w
        const x = -r * Math.cos(phi),
          z = r * Math.sin(phi)
        const curve = y - 0.64 * (x * x - z * z)
        let rgb
        if (basketball) {
          const distance = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(x) - (0.87 - 0.49 * z * z)))
          rgb = distance < 0.023 ? [39, 30, 25] : [209, 89, 34]
        } else if (tennis) {
          rgb = Math.abs(curve) < 0.055 ? [255, 255, 234] : [197, 216, 50]
        } else {
          const stitch = Math.sin(42 * phi + 11 * Math.abs(curve)) > 0.2
          rgb =
            Math.abs(curve) < 0.012 || (Math.abs(curve) < 0.104 && stitch) ? [180, 48, 36] : [242, 236, 223]
        }
        const n = (Math.random() - 0.5) * (tennis ? 48 : 22)
        const p = (v * w + u) * 4
        for (let c = 0; c < 3; c++) img.data[p + c] = rgb[c] + n
        img.data[p + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  })
  const bumpMap = texture(
    256,
    256,
    (ctx) => {
      for (let y = 0; y < 256; y += 8) {
        for (let x = -4; x < 260; x += 8) {
          const cx = x + (y % 16 ? 4 : 0)
          const g = ctx.createRadialGradient(cx, y + 4, 0, cx, y + 4, 4)
          g.addColorStop(0, '#fff')
          g.addColorStop(1, '#000')
          ctx.fillStyle = g
          ctx.fillRect(cx - 4, y, 8, 8)
        }
      }
    },
    false,
  )
  bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping
  bumpMap.repeat.set(14, 7)
  return { map, bumpMap, bumpScale: basketball ? 0.06 : 0.014 }
}

// Shared by both renderers. Dimensions in mm from the left of the
// footprint, with y measured up from the table and z towards the viewer.
function illustratedParts(item) {
  if (item.id !== 'desktop-arm' && item.id !== 'p1s-body') return null
  const parts = []
  function block(color, x, y, w, h, d, radius, z = 0, opacity = 1) {
    parts.push({ color, x, y, z, w, h, d, radius, opacity, round: false })
  }
  function ring(color, x, y, radius, h, z = 0) {
    parts.push({ color, x, y, z, w: 2 * radius, h, d: 2 * radius, radius, opacity: 1, round: true })
  }
  if (item.id === 'p1s-body') printerBody(block, ring)
  else desktopArm(block, ring, item.color || teal)
  return parts
}

// A straight teaching pose with two 150 mm links.
function desktopArm(block, ring, teal) {
  const graphite = '#283f49', alloy = '#aabcc1', mint = '#96c7bf', brass = '#efa838'
  const shoulder = 80, elbow = shoulder + 150, wrist = elbow + 150

  // Foot and column
  block(graphite, shoulder, 7, 160, 14, 160, 5)
  block(alloy, shoulder, 16, 140, 4, 140, 2)
  for (const x of [24, 136]) {
    for (const z of [-56, 56]) {
      ring(graphite, x, 20, 7, 4, z)
      ring(metal, x, 23, 4, 2, z)
    }
  }
  block(teal, shoulder, 31, 104, 26, 104, 8)
  block(graphite, shoulder, 47, 90, 6, 90, 3)
  block('#e7e7df', shoulder, 122, 78, 144, 78, 8)
  for (const z of [-39, 39]) {
    block(alloy, shoulder, 122, 34, 136, 3, 1, z)
    block(graphite, shoulder, 122, 20, 136, 4, 1, z)
    block(brass, shoulder, 167, 12, 28, 5, 1, z)
  }

  // Shoulder and lower link
  ring(graphite, shoulder, 202, 50, 16)
  ring(brass, shoulder, 213, 44, 6)
  block(teal, 155, 238, 150, 44, 60, 9)
  ring(teal, shoulder, 238, 42, 44)
  ring(graphite, shoulder, 263, 34, 6)
  ring(alloy, shoulder, 268, 24, 4)
  ring(graphite, shoulder, 271, 11, 2)
  ring(teal, elbow, 238, 35, 44)
  ring(graphite, elbow, 266, 31, 12)
  ring(brass, elbow, 275, 26, 6)

  // Upper link and downward-facing probe
  block(mint, 300, 300, 140, 44, 36, 7)
  for (const z of [-18, 18]) block(teal, 310, 300, 74, 8, 2, 1, z)
  ring(mint, elbow, 300, 34, 44)
  ring(graphite, elbow, 326, 30, 8)
  ring(teal, elbow, 335, 24, 10)
  ring(alloy, elbow, 341, 12, 2)
  ring(graphite, wrist, 341, 14, 18)
  ring(brass, wrist, 329, 17, 6)
  ring(teal, wrist, 300, 20, 52)
  ring(graphite, wrist, 267, 17, 14)
  ring(alloy, wrist, 220, 12, 80)
  ring(graphite, wrist, 171, 15, 18)
  ring(brass, wrist, 159, 11, 6)
  ring(graphite, wrist, 144, 5, 24)
}

// P1S exterior. Only the overall size is dimensional. The details behind
// the tinted glazing illustrate the machine and do not define usable space.
function printerBody(block, ring) {
  const mid = 194.5
  const shell = '#43494d', edge = '#20272b', dark = '#131b20', glass = '#1b303b'
  for (const x of [33, 356]) {
    for (const z of [-155, 144]) ring(dark, x, 5, 20, 10, z)
  }
  block(edge, mid, 23, 389, 26, 370, 8, -9.5)
  block(dark, mid, 234, 365, 404, 12, 3, -186)
  for (const x of [8, 381]) {
    block(shell, x, 237, 16, 422, 370, 7, -9.5)
    block(edge, x, 220, 16, 395, 22, 5, 167)
  }
  for (const z of [-171, 152]) block(shell, mid, 424, 389, 48, 47, 8, z)
  for (const x of [16, 373]) block(shell, x, 424, 32, 48, 290, 7, -10)

  // Print bed, guide rods and tool head seen through the door.
  for (const x of [43, 346]) {
    ring('#859297', x, 218, 5, 364, 131)
    ring(edge, x, 218, 5, 364, 110)
  }
  block(edge, mid, 100, 316, 25, 280, 6)
  block('#a38d62', mid, 114, 274, 4, 272, 2)
  block(shell, mid, 117, 264, 3, 264, 1)
  for (const y of [323, 347]) block('#98a9ae', mid, y, 357, 8, 9, 3, 47)
  block(edge, 157, 331, 86, 94, 70, 9, 82)
  block('#bec7c4', 157, 331, 75, 80, 28, 8, 119)
  block(edge, 157, 319, 39, 31, 3, 1, 134)
  block('#71c68c', 157, 352, 37, 5, 3, 1, 134)

  // Smoked door, hinges, handle and lid.
  block(glass, mid, 218, 357, 364, 5, 2, 173, 0.49)
  for (const y of [86, 348]) block('#101619', 19, y, 19, 43, 15, 4, 179)
  block(dark, 359, 218, 15, 76, 21, 5, 184)
  for (const z of [-168, 148]) block(edge, mid, 449, 377, 5, 38, 2, z)
  for (const x of [21, 368]) block(edge, x, 449, 30, 5, 282, 2, -10)
  block('#69888f', mid, 454, 336, 5, 302, 2, -10, 0.36)
  block(dark, mid, 455, 71, 6, 17, 3, 146)

  // Small upper-left display and navigation pad.
  block(dark, 70, 424, 112, 59, 22, 6, 182)
  block('#95bfc4', 51, 424, 59, 38, 1, 0.5, 193.25)
  for (const y of [433, 424, 415]) block(edge, 44, y, 33, 3, 1, 0, 194)
  block('#778284', 103, 424, 30, 10, 2, 1, 193.5)
  block('#778284', 103, 424, 10, 30, 2, 1, 193.5)
  block('#56cf8c', 331, 425, 31, 5, 3, 1, 176)
}

// Model in a 1 × 1 × 1 bounding box with its base on y=0. All ornament
// stays within that box. Build volumes describe empty space, not chassis.
function model(item) {
  const group = new T.Group()
  const {
    id,
    dims: [w, d, h],
    shape,
  } = item
  const color = item.color || teal
  function add(geometry, tint, x, y, z, options = {}) {
    const material = new T.MeshStandardMaterial({ color: tint, roughness: 0.55, ...options })
    const obj = new T.Mesh(geometry, material)
    obj.position.set(x, y, z)
    group.add(obj)
    return obj
  }
  function box(tint, a, b, c, x = 0, y = 0.5, z = 0, radius = 0) {
    return add(
      radius ? new RoundedBoxGeometry(a, b, c, 3, radius) : new T.BoxGeometry(a, b, c),
      tint,
      x,
      y,
      z,
    )
  }
  function cylinder(tint, r, height, y, x = 0, z = 0, segments = 64) {
    return add(new T.CylinderGeometry(r, r, height, segments), tint, x, y, z)
  }
  function turn(tint, profile) {
    return add(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        80,
      ),
      tint,
      0,
      0,
      0,
      { side: T.DoubleSide, roughness: 0.38 },
    )
  }

  const parts = illustratedParts(item)
  if (parts) {
    for (const p of parts) {
      const x = p.x - w / 2
      if (p.round) cylinder(p.color, p.radius, p.h, p.y, x, p.z)
      else {
        const mesh = box(p.color, p.w, p.h, p.d, x, p.y, p.z, p.radius)
        if (p.opacity < 1)
          Object.assign(mesh.material, { transparent: true, opacity: p.opacity, depthWrite: false, roughness: 0.15 })
      }
    }
    return group
  } else if (shape === 'printer') {
    const volume = box(color, 1, 1, 1)
    Object.assign(volume.material, { transparent: true, opacity: 0.055, depthWrite: false })
    const edges = new T.LineSegments(new T.EdgesGeometry(volume.geometry), new T.LineBasicMaterial({ color }))
    edges.position.y = 0.5
    group.add(edges)
    box('#454e52', 1, 0.028, 1, 0, -0.019, 0, 0.006)
    box('#adb6b5', 0.99, 0.007, 0.99, 0, -0.004, 0)
    const spacing = 10 ** Math.floor(Math.log10(Math.max(w, d) / 10))
    for (let i = 0; i * spacing <= Math.max(w, d); i++) {
      const length = i % 5 === 0 ? 0.04 : 0.018
      const mark = i * spacing
      if (mark <= w) box('#f8faf8', 0.003, length * 0.55, 0.001, mark / w - 0.5, -0.006 - length * 0.275, 0.5)
      if (mark <= d) box('#f8faf8', 0.001, length * 0.55, 0.003, 0.5, -0.006 - length * 0.275, mark / d - 0.5)
    }
  } else if (['basketball', 'tennis-ball', 'baseball'].includes(id)) {
    const ball = add(new T.SphereGeometry(0.5, 96, 64), '#ffffff', 0, 0.5, 0, ballSurface(id))
    ball.rotation.set(-0.18, 0.19, -0.19)
  } else if (id === 'credit-card' || id === 'galaxy-s26-ultra') {
    const path = new T.Shape()
    const a = 0.5,
      b = (0.5 * d) / w,
      r = id === 'credit-card' ? 0.037 : 0.085
    path.moveTo(-a + r, -b)
    path.lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r)
    path.lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b)
    path.lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r)
    path.lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b)
    const card = new T.ExtrudeGeometry(path, { depth: 1, bevelEnabled: false })
    card.rotateX(-Math.PI / 2).scale(1, 1, w / d)
    const face =
      id === 'galaxy-s26-ultra'
        ? texture(512, 1072, (ctx) => {
            ctx.fillStyle = '#20212c'
            ctx.fillRect(0, 0, 512, 1072)
            const glow = ctx.createLinearGradient(0, 0, 512, 1072)
            for (const [at, color] of [
              [0, '#111141'],
              [0.36, '#4a39af'],
              [0.46, '#a598ff'],
              [0.48, '#101543'],
              [1, '#5584cd'],
            ])
              glow.addColorStop(at, color)
            ctx.fillStyle = glow
            ctx.beginPath()
            ctx.roundRect(12, 12, 488, 1048, 34)
            ctx.fill()
            ctx.fillStyle = '#08091a'
            ctx.beginPath()
            ctx.arc(256, 37, 10, 0, tau)
            ctx.fill()
          })
        : texture(512, 320, (ctx) => {
            ctx.fillStyle = color
            ctx.fillRect(0, 0, 512, 320)
            ctx.fillStyle = '#dcbc70'
            ctx.beginPath()
            ctx.roundRect(55, 128, 76, 62, 9)
            ctx.fill()
            ctx.lineWidth = 2
            ctx.strokeStyle = '#9d793a'
            ctx.beginPath()
            for (const x of [80, 106]) {
              ctx.moveTo(x, 128)
              ctx.lineTo(x, 190)
            }
            for (const y of [148, 169]) {
              ctx.moveTo(55, y)
              ctx.lineTo(80, y)
              ctx.moveTo(106, y)
              ctx.lineTo(131, y)
            }
            ctx.stroke()
          })
    face.repeat.set(1, w / d)
    face.offset.set(0.5, 0.5)
    if (id === 'galaxy-s26-ultra') {
      // Keep the display on the upper face and the sides of the case neutral.
      add(card, color, 0, 0, 0, { metalness: 0.32 }).scale.y = 0.993
      const display = new T.ShapeGeometry(path)
      display.rotateX(-Math.PI / 2).scale(1, 1, w / d)
      add(display, '#fff', 0, 1, 0, {
        map: face,
        roughness: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    } else add(card, '#fff', 0, 0, 0, { map: face })
  } else if (id === 'pcb' || shape === 'board') {
    box(color, 1, 1, 1, 0, 0.5, 0, 0.025)
    if (id === 'pcb') {
      for (const side of [-1, 1]) {
        for (let i = -6; i <= 6; i++) {
          cylinder('#d1ac5f', 0.017, 0.01, 1, i * 0.07, side * 0.423, 16)
          cylinder('#303b37', 0.01, 0.01, 1.01, i * 0.07, side * 0.423, 16)
          box('#72ad90', 0.006, 0.01, 0.19, i * 0.07, 1, side * 0.3)
        }
        for (let i = -4; i <= 4; i++) {
          box('#debb6d', 0.017, 0.01, 0.13, i * 0.043, 1, side * 0.175)
        }
      }
      box('#26332f', 0.42, 0.01, 0.31, 0, 1.02, 0, 0.005)
    }
  } else if (id === 'aa-battery') {
    cylinder(metal, 0.49, 0.963, 0.4815)
    cylinder('#313839', 0.5, 0.65, 0.348)
    cylinder('#cf7f3b', 0.5, 0.24, 0.793)
    cylinder(metal, 0.16, 0.037, 0.9815)
    for (const [a, b] of [
      [0.15, 0.012],
      [0.04, 0.045],
    ])
      box('#fff5dc', a, b, 0.002, 0, 0.815, 0.501)
  } else if (id === 'soda-can') {
    turn(color, [
      [0, 0],
      [0.43, 0],
      [0.5, 0.06],
      [0.5, 0.91],
      [0.44, 0.976],
      [0, 0.976],
    ])
    cylinder(metal, 0.45, 0.014, 0.983)
    cylinder('#95999b', 0.415, 0.006, 0.993)
    box('#dfe3e4', 0.15, 0.004, 0.31, 0, 0.998, 0.03, 0.002)
  } else if (id === 'water-bottle') {
    turn('#b6e0e6', [
      [0, 0.01],
      [0.4, 0],
      [0.498, 0.04],
      [0.498, 0.7],
      [0.48, 0.78],
      [0.22, 0.89],
      [0.21, 0.93],
      [0, 0.93],
    ])
    cylinder('#4594ac', 0.5, 0.337, 0.44)
    cylinder('#2c709f', 0.25, 0.075, 0.9625)
  } else if (id === 'filament') {
    cylinder('#292b2d', 0.5, 0.065, 0.0325)
    cylinder('#292b2d', 0.5, 0.065, 0.9675)
    cylinder('#464a4b', 0.445, 0.87, 0.5)
    for (let i = 0; i < 24; i++) cylinder('#383b3d', 0.447, 0.012, 0.08 + i * 0.036)
    cylinder('#101111', 0.14, 0.003, 1)
    cylinder('#1a1b1c', 0.11, 0.003, 1.003)
  } else if (id === 'mug') {
    // The catalog specifies the body diameter excluding the handle.
    turn(color, [
      [0, 0.005],
      [0.425, 0],
      [0.48, 0.04],
      [0.5, 1],
      [0.454, 1],
      [0.436, 0.082],
      [0, 0.08],
    ])
  } else if (id === 'pencil') {
    cylinder(color, 0.5, 0.786, 0.485, 0, 0, 6)
    cylinder('#c56c68', 0.456, 0.05, 0.025)
    cylinder(metal, 0.49, 0.06, 0.08)
    add(new T.CylinderGeometry(0.08, 0.45, 0.098, 32), '#e3bc88', 0, 0.927, 0)
    add(new T.ConeGeometry(0.08, 0.024, 24), '#2f3535', 0, 0.988, 0)
  } else if (id === 'usb-c') {
    // Cross-section is a stadium with round ends, extruded in depth.
    const shape = new T.Shape()
    const r = h / (w * 2)
    shape.absarc(0.5 - r, 0, r, -Math.PI / 2, Math.PI / 2, false)
    shape.absarc(-0.5 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false)
    const port = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
    port.scale(1, w / h, 1)
    add(port, metal, 0, 0.5, -0.5)
    add(port.clone().scale(0.95, 0.83, 0.005), '#242a2a', 0, 0.5, 0.496)
    box('#495054', 0.66, 0.17, 0.005, 0, 0.5, 0.5)
    for (let i = -5; i <= 5; i++) box('#c09e56', 0.025, 0.07, 0.005, i * 0.055, 0.57, 0.503)
  } else if (id === 'apple') {
    turn(color, [
      [0, 0.069],
      [0.245, 0.005],
      [0.336, 0.063],
      [0.433, 0.262],
      [0.5, 0.57],
      [0.48, 0.736],
      [0.409, 0.86],
      [0.302, 0.911],
      [0.19, 0.9],
      [0, 0.79],
    ])
    cylinder('#695333', 0.024, 0.212, 0.891).rotation.z = -0.22
  } else if (id === 'dice') {
    box(color, 1, 1, 1, 0, 0.5, 0, 0.09)
    const dots = [
      [],
      [[0, 0]],
      [
        [-1, -1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 1],
        [-1, -1],
      ],
      [
        [-1, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
      ],
    ]
    dots.push([...dots[4], [0, 0]], [...dots[4], [-1, 0], [1, 0]])
    for (const [i, face] of [3, 4, 1, 6, 2, 5].entries()) {
      const up = new T.Vector3().setComponent(Math.floor(i / 2), i % 2 ? -1 : 1)
      const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), up)
      for (const [u, v] of dots[face]) {
        const pos = new T.Vector3(u * 0.263, 0.501, v * 0.263).applyQuaternion(turn)
        cylinder('#fff7ed', 0.075, 0.001, 0.5)
          .applyQuaternion(turn)
          .position.set(pos.x, pos.y + 0.5, pos.z)
      }
    }
  } else if (id === 'pin-header') {
    const pitch = item.measures.find((m) => m.label === 'Pin pitch').value
    const count = Math.round(w / pitch)
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) / count - 0.5
      box(color, 1 / count, 0.22, 1, x, 0.38, 0, 0.022)
      box('#c5a364', 0.25 / count, 1, 0.25, x, 0.5, 0, 0.005)
    }
  } else if (id === 'resistor') {
    // Axial body only. Read from the red end towards the gold tolerance band.
    turn(color, [
      [0, 0],
      [0.39, 0],
      [0.49, 0.038],
      [0.49, 0.155],
      [0.44, 0.22],
      [0.44, 0.78],
      [0.49, 0.845],
      [0.49, 0.962],
      [0.39, 1],
      [0, 1],
    ])
    cylinder('#b31f1c', 0.5, 0.07, 0.898)
    cylinder('#62367e', 0.45, 0.07, 0.675)
    cylinder('#171922', 0.45, 0.07, 0.48)
    cylinder('#be9635', 0.5, 0.07, 0.102)
  } else if (id === 'penny') {
    cylinder(color, 0.5, 0.94, 0.47)
    cylinder('#a65d3b', 0.46, 0.06, 0.97)
  } else if (id === 'hanging-mass') {
    turn(color, [
      [0, 0],
      [0.48, 0],
      [0.5, 0.025],
      [0.5, 0.845],
      [0.48, 0.865],
      [0.16, 0.865],
      [0.16, 0.923],
      [0.22, 0.938],
      [0.22, 0.99],
      [0.2, 1],
      [0, 1],
    ])
  } else if (id === 'wrench') {
    box(color, 0.782, 0.73, 0.42, 0, 0.5, 0, 0.08)
    const head = new T.Shape()
    head.absarc(0, 0, 0.5, -Math.PI * 0.8, Math.PI * 0.8, false)
    head.lineTo(0.1, 0.294)
    head.lineTo(0.1, -0.294)
    head.closePath()
    const jaw = new T.ExtrudeGeometry(head, { depth: 1, bevelEnabled: false })
    jaw.rotateX(-Math.PI / 2).scale(d / w, 1, 1)
    add(jaw, color, -0.44, 0, 0)
    const ring = new T.Shape()
    ring.absarc(0, 0, 0.425, 0, tau, false)
    const opening = new T.Path()
    opening.absarc(0, 0, 0.282, 0, tau, true)
    ring.holes.push(opening)
    const end = new T.ExtrudeGeometry(ring, { depth: 1, bevelEnabled: false, curveSegments: 32 })
    end.rotateX(-Math.PI / 2).scale(d / w, 1, 1)
    add(end, color, 0.44, 0, 0)
  } else if (shape === 'sphere') {
    add(new T.SphereGeometry(0.5, 72, 48), color, 0, 0.5, 0)
  } else if (shape === 'cylinder') {
    cylinder(color, 0.5, 1, 0.5)
  } else {
    box(color, 1, 1, 1, 0, 0.5, 0, id === 'brick' ? 0.022 : 0.006)
  }
  group.scale.set(w, h, d)
  return group
}

function gridPlane({ step, span, width }) {
  // A single transparent map keeps the grid aligned as the camera rotates.
  const side = Math.ceil((width + span * 1.3) / (2 * step)) * 2 * step
  const map = texture(1536, 1536, (ctx) => {
    ctx.translate(768, 768)
    const px = 1536 / side
    const spacing = step * px
    for (let i = 0; i <= (side / step) * 2.5; i++) {
      const offset = (i * spacing) / 5
      ctx.lineWidth = i % 5 ? 1 : 2.4
      ctx.strokeStyle = i % 5 ? '#e3e7e4' : '#ccdad5'
      for (const sign of [1, -1]) {
        ctx.beginPath()
        ctx.moveTo(offset * sign, -768)
        ctx.lineTo(offset * sign, 768)
        ctx.moveTo(-768, offset * sign)
        ctx.lineTo(768, offset * sign)
        ctx.stroke()
      }
    }
    const fade = ctx.createRadialGradient(0, 0, 330, 0, 0, 762)
    fade.addColorStop(0, '#fff')
    fade.addColorStop(1, '#ffffff00')
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = fade
    ctx.fillRect(-768, -768, 1536, 1536)
  })
  const plane = new T.Mesh(
    new T.PlaneGeometry(side, side),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -0.001 * span
  plane.renderOrder = -2
  return plane
}

function contactShadow({ id, shape, dims: [w, d] }, offset) {
  if (id === 'desktop-arm') {
    // Only the square foot touches the ground.
    offset -= (w - d) / 2
    w = d
  }
  const ball = shape === 'sphere'
  const map = texture(256, 256, (ctx) => {
    ctx.filter = ball ? 'blur(22px)' : 'blur(9px)'
    ctx.fillStyle = ball ? '#424437a0' : '#42443748'
    ctx.beginPath()
    if (shape === 'box' || shape === 'board' || shape === 'printer') ctx.rect(32, 32, 192, 192)
    else ctx.arc(128, 128, ball ? 42 : 90, 0, tau)
    ctx.fill()
  })
  const plane = new T.Mesh(
    new T.PlaneGeometry(w * 1.4, d * 1.4),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.renderOrder = -1
  plane.position.set(offset, -0.0001 * w, 0)
  return plane
}

function sizeObserver(el, canvas, draw) {
  const resize = () => draw(Math.max(1, el.clientWidth), Math.max(1, el.clientHeight))
  const observer = new ResizeObserver(resize)
  observer.observe(el)
  el.append(canvas)
  resize()
  return () => {
    observer.disconnect()
    canvas.remove()
  }
}

// Orthographic projection preserves one pixel-to-mm ratio everywhere in
// the viewing plane. Keep a readable scale bar even at a low camera angle.
function scaleBar(canvas) {
  const frame = document.createElement('div')
  frame.style.cssText = 'position:relative;width:100%;height:100%'
  const label = document.createElement('div')
  label.style.cssText =
    'position:absolute;bottom:12px;left:14px;padding:4px 6px;pointer-events:none;' +
    'background:#f6f6f2d9;color:#11736b;font:600 12px/1.3 system-ui;text-align:center'
  const bar = document.createElement('div')
  bar.style.cssText = 'box-sizing:border-box;height:6px;border:2px solid;border-top:0;margin:0 auto'
  const text = document.createTextNode('')
  label.append(text, bar)
  frame.append(canvas, label)
  let previous
  function update(pxPerMM) {
    if (pxPerMM === previous) return
    previous = pxPerMM
    const unit = 10 ** Math.floor(Math.log10(90 / pxPerMM))
    const value = unit * [10, 5, 2.5, 2, 1].find((k) => k * unit * pxPerMM <= 90.0001)
    text.nodeValue = +value.toPrecision(6) + ' mm'
    bar.style.width = value * pxPerMM + 'px'
  }
  return { frame, update }
}

// No GPU required. Retain exact relative dimensions and both orthographic
// views in browsers which block WebGL or cannot allocate another context.
function planView(el, canvas, items, grid, mode) {
  const { width, centers, depth, height, step } = grid
  const ctx = canvas.getContext('2d')
  let top = false
  function draw(w = el.clientWidth, h = el.clientHeight) {
    const scale = Math.min((w * 0.82) / width, (h * 0.68) / (top ? depth : height))
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = w * ratio
    canvas.height = h * ratio
    ctx.scale(ratio, ratio)
    ctx.fillStyle = '#f6f6f2'
    ctx.fillRect(0, 0, w, h)
    const mid = h * 0.46
    const baseline = mid + ((top ? depth : height) * scale) / 2
    ctx.lineWidth = 1
    ctx.strokeStyle = '#d8e1dc'
    const spacing = step * scale
    // Skip over subpixel ticks in edge-on views.
    const pitch = spacing * Math.max(1, Math.ceil(8 / spacing))
    for (let x = (w / 2) % pitch; x < w; x += pitch) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = baseline % pitch; y < h; y += pitch) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    items.forEach((item, i) => {
      const x = w / 2 + scale * centers[i]
      const a = item.dims[0] * scale,
        b = item.dims[top ? 1 : 2] * scale
      const y = top ? mid : baseline - b / 2
      const parts = illustratedParts(item)
      if (parts) {
        const near = (p) => (top ? p.y + p.h / 2 : p.z + p.d / 2)
        ctx.save()
        ctx.translate(x - a / 2, top ? mid : baseline)
        ctx.scale(scale, scale)
        for (const p of parts.sort((a, b) => near(a) - near(b))) {
          ctx.globalAlpha = (mode === 'overlay' ? 0.52 : 1) * p.opacity
          ctx.fillStyle = p.color
          ctx.beginPath()
          if (top && p.round) ctx.arc(p.x, p.z, p.radius, 0, tau)
          else {
            const v = top ? p.z : -p.y
            const size = top ? p.d : p.h
            ctx.roundRect(p.x - p.w / 2, v - size / 2, p.w, size, p.round ? 0 : p.radius)
          }
          ctx.fill()
        }
        ctx.restore()
        return
      }
      ctx.beginPath()
      const round = item.shape === 'sphere' || (top && item.shape === 'cylinder')
      if (round) ctx.ellipse(x, y, a / 2, b / 2, 0, 0, tau)
      else ctx.rect(x - a / 2, y - b / 2, a, b)
      ctx.fillStyle = ctx.strokeStyle = item.shape === 'printer' ? teal : item.color || teal
      ctx.lineWidth = 2
      ctx.globalAlpha = item.shape === 'printer' ? 0.07 : mode === 'overlay' ? 0.47 : 0.86
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.stroke()
    })
    ctx.fillStyle = ctx.strokeStyle = teal
    ctx.font = '600 13px system-ui'
    ctx.textAlign = 'center'
    const count = Math.max(1, Math.ceil(56 / spacing))
    const length = spacing * count
    const lineY = baseline + 14
    if (length < w * 0.9) {
      ctx.beginPath()
      for (const dir of [-1, 1]) {
        const x = w / 2 + (dir * length) / 2
        ctx.moveTo(x, lineY - 4)
        ctx.lineTo(x, lineY + 4)
        ctx.moveTo(x, lineY)
        ctx.lineTo(w / 2, lineY)
      }
      ctx.stroke()
      ctx.fillText(+(step * count).toPrecision(6) + ' mm', w / 2, lineY + 18)
    }
    ctx.textAlign = 'left'
    ctx.fillText(top ? 'Top view · 2D' : 'Front view · 2D', 12, 20)
  }
  const dispose = sizeObserver(el, canvas, draw)
  return {
    webgl: false,
    step,
    dispose,
    reset() {
      top = false
      draw()
    },
    top() {
      top = true
      draw()
    },
  }
}

export function mountScene(element, items, mode = 'beside') {
  const grid = layout(items, mode)
  const { span, height, centers, step } = grid
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute(
    'aria-label',
    items.map((item) => item.name || item.id).join(' and ') + ' shown to scale',
  )
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!gl) return planView(element, canvas, items, grid, mode)
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  const scene = new T.Scene()
  scene.background = new T.Color('#f6f6f2')
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001 * span, 20 * span)
  const key = new T.DirectionalLight('#fff9ef', 2.2)
  key.position.set(-4, 7, 4)
  const rim = new T.DirectionalLight('#f1faff', 1.05)
  rim.position.set(2, 3, -4)
  scene.add(new T.HemisphereLight('#f8fcff', '#e2d9ca', 1.85), key, rim, gridPlane(grid))
  const ghost = mode === 'overlay' && items.length > 1 && !items.some((i) => i.shape === 'printer')
  const size = (i) => Math.max(...i.dims)
  const translucent = size(items[0]) > size(items.at(-1)) ? 0 : 1
  items.forEach((item, i) => {
    const obj = model(item)
    obj.position.x = centers[i]
    if (ghost && i === translucent) {
      obj.traverse((mesh) => {
        if (!mesh.material) return
        Object.assign(mesh.material, { transparent: true, opacity: 0.34, depthWrite: false })
      })
    }
    scene.add(obj, contactShadow(item, centers[i]))
  })

  const controls = new OrbitControls(camera, canvas)
  controls.zoomToCursor = true
  controls.minZoom = 0.25
  controls.maxZoom = 15
  controls.maxPolarAngle = Math.PI / 2 - 0.005
  const scale = scaleBar(canvas)
  let width
  const render = () => {
    if (!width) return
    renderer.render(scene, camera)
    scale.update((width * camera.zoom) / (camera.right - camera.left))
  }
  let topView = false
  function sizeCamera(w, h) {
    const aspect = w / h
    const a = topView ? 0 : 0.36,
      e = topView ? Math.PI / 2 : 0.47
    // Fit the projected extents of both bounding boxes, preserving a common
    // scale even when one object is much smaller than the other.
    const across = grid.width * Math.cos(a) + grid.depth * Math.sin(a)
    const tall =
      grid.height * Math.cos(e) + (grid.depth * Math.cos(a) + grid.width * Math.sin(a)) * Math.sin(e)
    const half = Math.max((across * 1.15) / aspect, tall + span * 0.39) / 2
    camera.left = -half * aspect
    camera.right = half * aspect
    camera.top = half
    camera.bottom = -half
    camera.updateProjectionMatrix()
  }
  function view(top) {
    topView = top
    controls.target.set(0, height / 2, 0)
    camera.zoom = 1
    camera.position
      .setFromSphericalCoords(span * 5, top ? 0.00001 : Math.PI / 2 - 0.47, top ? 0 : 0.36)
      .add(controls.target)
    sizeCamera(Math.max(element.clientWidth, 1), Math.max(element.clientHeight, 1))
    controls.update()
    render()
  }
  view(false)
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    canvas.getAttribute('aria-label') + '. Use arrow keys to rotate, plus and minus to zoom, and 0 to reset.',
  )
  function onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    switch (event.key) {
      case 'ArrowLeft':
        controls.rotateLeft(0.15)
        break
      case 'ArrowRight':
        controls.rotateLeft(-0.15)
        break
      case 'ArrowUp':
        controls.rotateUp(0.15)
        break
      case 'ArrowDown':
        controls.rotateUp(-0.15)
        break
      case '+':
      case '=':
        controls.dollyIn(0.85)
        break
      case '-':
        controls.dollyOut(0.85)
        break
      case '0':
        view(false)
        break
      default:
        return
    }
    event.preventDefault()
  }
  canvas.addEventListener('keydown', onKey)
  controls.addEventListener('change', render)
  const unmount = sizeObserver(element, scale.frame, (w, h) => {
    width = w
    renderer.setSize(w, h, false)
    sizeCamera(w, h)
    render()
  })
  return {
    webgl: true,
    step,
    reset() {
      view(false)
    },
    top() {
      view(true)
    },
    dispose() {
      canvas.removeEventListener('keydown', onKey)
      controls.removeEventListener('change', render)
      controls.dispose()
      unmount()
      scene.traverse((obj) => {
        obj.geometry?.dispose()
        obj.material?.map?.dispose()
        obj.material?.bumpMap?.dispose()
        obj.material?.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
