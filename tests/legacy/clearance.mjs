import { coachwork } from './coachwork.ts'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })
const data = readFileSync('../archive/sovereign/assets/sovereign.glb')
const g = await new GLTFLoader().parseAsync(new Uint8Array(data).buffer, '')
coachwork(g.scene)
const frames = JSON.parse(readFileSync('../archive/sovereign/assets/sovereign.json', 'utf8'))
const cam = g.cameras[0],
  hinge = g.scene.getObjectByName('Door_RR'),
  mix = new T.AnimationMixer(g.scene)
mix.clipAction(T.AnimationClip.findByName(g.animations, 'Arrival')).play()
const objects = []
g.scene.traverseVisible((mesh) => {
  if (mesh.isMesh) objects.push([mesh, new MeshBVH(mesh.geometry)])
})
let min = Infinity,
  at
for (let i of [...frames.keys(), ...Array.from(frames.keys()).reverse()]) {
  mix.setTime((i / 120) * 4.99999)
  g.scene.updateMatrixWorld(true)
  const pos = cam.getWorldPosition(new T.Vector3()),
    f = frames[i]
  assert.ok(
    pos.distanceTo(new T.Vector3(...f.position)) < 0.001 &&
      cam.getWorldDirection(new T.Vector3()).angleTo(new T.Vector3(...f.target).sub(pos)) < 0.001 &&
      Math.abs(T.MathUtils.radToDeg(hinge.rotation.y) - f.door) < 0.06,
  )
  for (const [mesh, bvh] of objects) {
    const hit = bvh.closestPointToPoint(mesh.worldToLocal(pos.clone()))
    if (!hit) continue
    const distance = mesh.localToWorld(hit.point).distanceTo(pos)
    if (distance < min) {
      min = distance
      at = [i, mesh.name, mesh.material.name]
    }
  }
}
console.log('Closest surface', min, at, 'near', cam.near, 'meshes', objects.length)
assert.ok(min > cam.near * 2)
