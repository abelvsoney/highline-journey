import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// All dimensions in the source vehicle's coordinates, in metres. Static details
// are grouped by finish so an entire set of spokes draws in one call.
export function coachwork(root: T.Object3D) {
  // The original armrest pad was baked into the static body. The moving
  // panel already has its own upholstered pad, so omit the duplicate faces.
  const seats = root.getObjectByName('Mesh_Body_47') as T.Mesh
  const pos = seats.geometry.attributes.position
  const index = seats.geometry.index!
  const faces = []
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    if (
      pos.getX(a) < -0.8 &&
      pos.getZ(a) < -0.48 &&
      pos.getZ(a) > -1.04 &&
      pos.getY(a) > 0.77 &&
      pos.getY(a) < 0.8
    )
      continue
    faces.push(a, index.getX(i + 1), index.getX(i + 2))
  }
  seats.geometry.setIndex(faces)
  const group = new T.Group()
  group.name = 'Coachwork'
  root.add(group)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  function finish(name: string, color: number, metalness: number, roughness: number) {
    const m = new T.MeshStandardMaterial({ name, color, metalness, roughness })
    batches.set(m, [])
    return m
  }
  const black = finish('Obsidian', 0x10151e, 0.4, 0.21)
  const saddle = finish('Saddle', 0x402923, 0.03, 0.52)
  const nappa = finish('Parchment', 0xb28d6e, 0.02, 0.53)
  const trim = finish('Inlay', 0xaa9882, 0.9, 0.24)
  const metal = finish('Forged', 0xa9afb8, 0.95, 0.23)
  const dark = finish('Graphite', 0x2c3039, 0.76, 0.32)
  const screen = finish('Entertainment', 0x05090f, 0.28, 0.105)
  const light = finish('Warm strip', 0xe7b580, 0.05, 0.2)
  light.emissive.setHex(0xffab57)
  light.emissiveIntensity = 1.35
  const running = finish('Running lights', 0xe3f4ff, 0.28, 0.15)
  running.emissive.setHex(0xc7e1ff)
  function add(mat: T.Material, geo: T.BufferGeometry, x: number, y: number, z: number) {
    const g = geo.index ? geo.toNonIndexed() : geo
    batches.get(mat)!.push(g.translate(x, y, z))
    if (g !== geo) geo.dispose()
  }
  function box(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.002,
    angle = 0,
  ) {
    add(mat, new RoundedBoxGeometry(w, h, d, r > 0.012 ? 4 : 1, r).rotateX(angle), x, y, z)
  }
  const tau = Math.PI * 2
  for (const side of [-1, 1]) {
    const x = 0.41 * side
    // Sculpted backs taper toward the headrests. The recesses sit behind the B pillar.
    box(saddle, x, 0.805, -0.223, 0.519, 0.605, 0.161, 0.073, -0.35)
    box(nappa, x, 0.808, -0.241, 0.474, 0.536, 0.147, 0.066, -0.35)
    box(saddle, x, 0.668, -0.249, 0.423, 0.218, 0.073, 0.035, -0.35)
    box(trim, x, 0.757, -0.31, 0.37, 0.005, 0.008, 0.002)
    box(black, x, 0.747, -0.312, 0.372, 0.012, 0.009)
    box(trim, x, 0.965, -0.364, 0.395, 0.227, 0.043, 0.019, -0.25)
    box(black, x, 0.965, -0.368, 0.391, 0.223, 0.049, 0.019, -0.25)
    box(screen, x, 0.965, -0.377, 0.362, 0.194, 0.037, 0.016, -0.25)
    box(light, x, 0.836, -0.33, 0.298, 0.0025, 0.006)
    box(nappa, x, 1.251, -0.328, 0.314, 0.209, 0.192, 0.069, -0.12)
    box(saddle, x, 1.251, -0.402, 0.226, 0.127, 0.051, 0.025, -0.12)
    box(black, x, 0.385, 0.094, 0.49, 0.214, 0.443, 0.045)
    for (const v of [-1, 1]) {
      box(dark, x + v * 0.165, 0.285, 0.125, 0.047, 0.049, 0.58, 0.008)
      box(trim, x + v * 0.165, 0.297, -0.049, 0.023, 0.006, 0.215)
    }
    // Twin climate vents, with an illuminated thumbwheel and separate vanes.
    box(trim, side * 0.061, 0.565, -0.217, 0.106, 0.1, 0.018, 0.009)
    box(black, side * 0.061, 0.565, -0.22, 0.101, 0.095, 0.021, 0.008)
    for (let j = 0; j < 6; j++) box(dark, side * 0.061, 0.53 + j * 0.014, -0.235, 0.094, 0.006, 0.009)
    box(trim, side * 0.064, 0.56, -0.241, 0.036, 0.011, 0.006)
    box(light, side * 0.064, 0.562, -0.246, 0.023, 0.002, 0.002)
    box(light, side * 0.408, 0.443, -0.135, 0.315, 0.003, 0.012)
    // Brushed sill insert and backlit lower reveal.
    box(metal, side * 0.875, 0.389, -0.636, 0.047, 0.008, 0.855, 0.004)
    box(light, side * 0.849, 0.393, -0.636, 0.003, 0.002, 0.742)
    // Machine-turned rims, narrow split spokes and cap bevels.
    for (const z of [1.8, -1.72]) {
      for (const [radius, tube, offset] of [
        [0.292, 0.004, 0.127],
        [0.278, 0.003, 0.124],
        [0.059, 0.004, 0.116],
        [0.039, 0.002, 0.12],
      ]) {
        add(
          metal,
          new T.TorusGeometry(radius, tube, 6, 96).rotateY(Math.PI / 2),
          side * (0.835 + offset),
          0.39,
          z,
        )
      }
      for (let i = 0; i < 30; i++) {
        const a = (i * tau) / 30
        const geo = new T.BoxGeometry(0.018, 0.227, 0.013, 1, 3, 1)
        const pos = geo.getAttribute('position')
        for (let k = 0; k < pos.count; k++) {
          const t = pos.getY(k) / 0.227 + 0.5
          pos.setX(k, pos.getX(k) + side * 0.023 * t)
          pos.setZ(k, pos.getZ(k) * (1.5 - t) + 0.023 * t * t)
        }
        geo.computeVertexNormals()
        add(i % 3 === 0 ? dark : metal, geo.translate(side * 0.937, 0.166, 0).rotateX(a), 0, 0.39, z)
      }
      add(
        black,
        new T.CylinderGeometry(0.04, 0.04, 0.01, 48).rotateZ(Math.PI / 2),
        side * 0.948,
        0.39,
        z,
      )
    }
    // DRL brows, edge of the intake and a small return around the lamp.
    add(
      running,
      new RoundedBoxGeometry(0.31, 0.008, 0.013, 1, 0.003).rotateY(side * 0.24),
      side * 0.669,
      0.905,
      2.506,
    )
    box(dark, side * 0.585, 0.322, 2.5, 0.185, 0.046, 0.022, 0.009)
  }
  box(black, 0, 0.456, -0.183, 0.246, 0.365, 0.086, 0.03)
  box(trim, 0, 0.459, -0.228, 0.184, 0.007, 0.003)
  box(screen, 0, 0.412, -0.228, 0.186, 0.071, 0.012, 0.006)
  box(light, 0, 0.421, -0.235, 0.074, 0.002, 0.002)
  // Satin grille vanes follow the curvature under the factory chrome surround.
  for (let i = -18; i <= 18; i++) {
    const x = 0.0225 * i
    box(dark, x, 0.71, 2.554 - 0.132 * x * x, 0.009, 0.334, 0.013, 0.002, -0.035)
  }
  box(metal, 0, 0.716, 2.572, 0.014, 0.36, 0.014, 0.002, -0.036)
  // No new transforms are applied to the moving door.
  for (const [m, parts] of batches) {
    if (!parts.length) {
      m.dispose()
      continue
    }
    const merged = mergeGeometries(parts)
    const mesh = new T.Mesh(merged, m)
    mesh.name = 'Detail_' + m.name
    group.add(mesh)
    for (const p of parts) p.dispose()
  }
  return group
}
