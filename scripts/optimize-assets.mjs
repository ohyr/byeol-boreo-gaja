// Builds the optimized, web-ready assets in public/ from raw ones: the legacy project's, and the
// models in assets-src/ that have since replaced some of them.
//
//   pnpm assets                      # reads ../byeolboleogaja/frontend/src/assets and assets-src/
//   LEGACY_ASSETS=/path pnpm assets  # or point at another checkout of the 2022 repository
//
// The outputs are committed, so this only needs to run when the list below changes.
// Pipeline per model: spec/gloss -> metal/rough, merge meshes, weld, simplify (lossless-ish),
// WebP textures capped at TEXTURE_SIZE, meshopt compression.

import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join as joinPath, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  dedup,
  flatten,
  getBounds,
  join,
  mergeDocuments,
  meshopt,
  metalRough,
  palette,
  prune,
  simplify,
  textureCompress,
  unpartition,
  weld,
} from '@gltf-transform/functions'
import draco3d from 'draco3d'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { Color, Matrix4, Quaternion, ShapeUtils, Vector2, Vector3 } from 'three'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LEGACY = resolve(ROOT, process.env.LEGACY_ASSETS ?? '../byeolboleogaja/frontend/src/assets')
/** Models that replaced 2022 ones, kept exactly as they were downloaded. ASSETS.md says where each is from. */
const SOURCES = resolve(ROOT, 'assets-src')
const TEXTURE_SIZE = 1024

// The orbiter's colours. NASA's model comes all grey, but its materials follow the real paintwork:
// one for the black tiles, one for the white blankets, one for the glass, and so on.
const WHITE = { color: '#f2f2ee', roughness: 0.75 }
const TILES = { color: '#1c1d21', roughness: 0.9 }
const GLASS = { color: '#262b36', roughness: 0.25 }
const ORBITER_PAINT = {
  lambert3SG: WHITE,
  lambert17SG: WHITE,
  lambert2SG: WHITE,
  lambert20SG: WHITE,
  // payload bay doors, and the skin around the tail
  lambert10SG: { color: '#e2e3de', roughness: 0.6 },
  lambert15SG: { color: '#d8d9d5', roughness: 0.75 },
  // the belly, the window frames, the edges of the tail
  blinn3SG: TILES,
  lambert12SG: TILES,
  // nose cap and window panes; leading edges of the wings
  blinn1SG: GLASS,
  anisotropic1SG: GLASS,
  lambert19SG: { color: '#7a7e86', roughness: 0.7 },
  // thruster panels on the nose, the hatch
  lambert13SG: { color: '#c4c7cc', roughness: 0.75 },
  lambert18SG: { color: '#3a3d44', roughness: 0.8 },
  lambert14SG: { color: '#8a8d93', roughness: 0.75 },
  lambert5SG: { color: '#2c2f35', roughness: 0.8 },
  // engines: their mounts, the bells outside, the bells inside
  lambert4SG: { color: '#8c9097', roughness: 0.6, metalness: 0.4 },
  blinn6SG: { color: '#4b4e55', roughness: 0.45, metalness: 0.7 },
  blinn4SG: { color: '#3a3c42', roughness: 0.45, metalness: 0.7 },
  boosters_initial: { color: '#6c7078', roughness: 0.45, metalness: 0.7 },
  lambert9SG: { color: '#151619', roughness: 0.9 },
}

/**
 * @typedef {object} ModelJob
 * @property {string} from
 * @property {string} to
 * @property {string} [dir] where `from` is; the legacy assets unless given
 * @property {string[]} [parts] more files laid over the first one, all at their own origin (kit parts)
 * @property {boolean | { ratio: number, error: number }} [simplify]
 * @property {boolean} [quantize]
 * @property {boolean} [dropHidden]
 * @property {number} [textureSize]
 * @property {boolean} [animated]
 * @property {string[]} [clips] of an animated model: the animations that are kept; all of them unless given
 * @property {RegExp} [dropNodes] nodes left out, with everything under them
 * @property {boolean} [keepTextures] textures stay as they are: a palette of a few pixels would smear as WebP
 * @property {boolean} [mergeAnimated] the file animates its parts one by one: without this they stay separate
 *   meshes even after the animations are dropped (as the parts of the 2022 ground and of Lodos do)
 * @property {RegExp} [without] materials whose triangles are left out; triangles with no material count as ''
 * @property {Record<string, { color: string, roughness?: number, metalness?: number }>} [paint] new colours, by material name
 * @property {boolean} [palette] flat colours only: gathers them into one small texture, so the model is one draw call
 * @property {{ forward: string, up: string }} [facing] which way the model's nose and top point ('+x', '-z', ...); it is turned to face +z, top up
 * @property {number} [longest] the model is scaled until its longest side is this long
 * @property {[number, number, number]} [anchor] the point of its bounding box that becomes the origin: [0.5, 0, 0.5] is the middle of the underside
 */

/** @type {ModelJob[]} */
const MODELS = [
  // The ground needs extra care:
  // - it ships camera/light animation tracks from the DCC export (dropped with all animations);
  // - the street layout is in the file twice, in the exact same place with different colours. The 2022
  //   scene only ever showed the copy drawn last, so the earlier copy is removed (dropHidden);
  // - it is 570 units long with road markings a hair above the asphalt, so vertices stay unquantized.
  {
    from: 'model/world/mdl-ground.glb',
    to: 'models/world/ground.glb',
    simplify: false,
    quantize: false,
    dropHidden: true,
  },

  // Museum, first floor: six space telescopes and the furniture around them.
  { from: 'model/museum/mdl-hubble.glb', to: 'models/museum/hubble.glb' },
  { from: 'model/museum/mdl-james.glb', to: 'models/museum/jwst.glb' },
  { from: 'model/museum/mdl-fermi.glb', to: 'models/museum/fermi.glb' },
  { from: 'model/museum/mdl-kepler.glb', to: 'models/museum/kepler.glb' },
  { from: 'model/museum/mdl-exit.glb', to: 'models/museum/exit-sign.glb' },
  // Behind one of the gallery's pictures: a galaxy made of points, and the ship that flies back.
  { from: 'model/museum/mdl-rubin.glb', to: 'models/museum/galaxy.glb', simplify: false },
  { from: 'model/museum/mdl-spaceship.glb', to: 'models/museum/lodos.glb' },

  // The moon. The terrain is one big textured mesh seen up close, so it keeps a larger texture.
  { from: 'model/moon/mdl-moon-ground.glb', to: 'models/moon/ground.glb', simplify: false, textureSize: 2048 },
  // The rabbit is rigged and plays a looping clip: its skeleton and animation must survive.
  { from: 'model/moon/mdl-rabbit.glb', to: 'models/moon/rabbit.glb', simplify: false, animated: true },

  // --- Replacements from NASA 3D Resources, read from assets-src/.

  // Both telescopes are recentred, so a placement says where the middle of the exhibit is.
  // Chandra has a stray cube with no material hidden inside it.
  { dir: SOURCES, from: 'nasa/Chandra X-ray Observatory.glb', to: 'models/museum/chandra.glb', without: /^$/, anchor: [0.5, 0.5, 0.5] },
  // Spitzer comes as 62,000 triangles in 43 flat colours.
  {
    dir: SOURCES,
    from: 'nasa/Spitzer Space Telescope.glb',
    to: 'models/museum/spitzer.glb',
    anchor: [0.5, 0.5, 0.5],
    palette: true,
    simplify: { ratio: 0.35, error: 0.001 },
  },
  // The file is the whole launch stack. Only the orbiter is kept: the tank, the boosters, the wing
  // decals (which have no picture) and thousands of bolt heads are left out. It ends up in metres,
  // nose toward +z, standing on its origin.
  {
    dir: SOURCES,
    from: 'nasa/Space Shuttle (A).glb',
    to: 'models/world/spaceship.glb',
    // every one of its 177 parts has a track of the launch
    mergeAnimated: true,
    without: /^(shuttlesrbsande.*|blinn2SG|initialShadingGr.*|lambert[78]SG)$/,
    paint: ORBITER_PAINT,
    palette: true,
    simplify: { ratio: 0.4, error: 0.001 },
    facing: { forward: '-z', up: '+y' },
    longest: 37.2,
    anchor: [0.5, 0, 0.5],
  },
  // Three parts of the kit, which are modelled to fit together at the origin. Turned over so the
  // dishes point at the ground, and one unit from wing tip to wing tip.
  {
    dir: SOURCES,
    from: 'nasa/Satellite Kit body 1.glb',
    parts: ['nasa/Satellite Kit wings 2.glb', 'nasa/Satellite Kit radio 2.glb'],
    to: 'models/world/satellite.glb',
    paint: { 'SatelliteBodyMetal.001': { color: '#d9a441', roughness: 0.4, metalness: 0.6 } },
    palette: true,
    simplify: false,
    facing: { forward: '+z', up: '-y' },
    longest: 1,
    anchor: [0.5, 0.5, 0.5],
  },

  // --- Replacements from Quaternius' packs (CC0), read from assets-src/.

  // The townspeople are rigged and stand breathing: each keeps its skeleton and its one idle clip.
  // They are coloured from a palette texture of a few pixels, which is left alone.
  ...[
    ['ultimate-monsters/Wizard.gltf', 'npc-observatory.glb'],
    ['ultimate-monsters/Alien.gltf', 'npc-library.glb'],
    ['ultimate-monsters/Cat.gltf', 'npc-museum.glb'],
    ['ultimate-monsters/Bunny.gltf', 'npc-horoscope.glb'],
  ].map(([from, to]) => ({
    dir: SOURCES,
    from: `quaternius/${from}`,
    to: `models/world/${to}`,
    simplify: false,
    animated: true,
    clips: ['Idle'],
    keepTextures: true,
  })),
  // The pack's astronauts carry a pistol. The pilot does not.
  {
    dir: SOURCES,
    from: 'quaternius/ultimate-space-kit/Astronaut_FinnTheFrog.gltf',
    to: 'models/world/npc-spaceship.glb',
    simplify: false,
    animated: true,
    clips: ['Idle'],
    dropNodes: /^Pistol$/,
    keepTextures: true,
  },
  // The glass dome on the museum's roof (the museum itself is built in code).
  { dir: SOURCES, from: 'quaternius/ultimate-space-kit/GeodesicDome.gltf', to: 'models/world/museum-dome.glb', simplify: false, keepTextures: true },
  // The library: 96 units from end to end, standing on its origin with its door toward +z.
  {
    dir: SOURCES,
    from: 'quaternius/buildings-pack/Building1_Large.obj',
    to: 'models/world/library.glb',
    palette: true,
    longest: 96,
    anchor: [0.5, 0, 0.5],
  },
]

/** @type {{ from: string, to: string, width: number, height?: number, quality: number, trim?: boolean }[]} */
const IMAGES = [
  // 8000x4000 equirectangular night sky, 25 MB as shipped in 2022.
  { from: 'img/world/bg-world.jpg', to: 'textures/sky-world.webp', width: 4096, height: 2048, quality: 80 },
  // The team's logo, background already removed.
  { from: 'img/common/logo-rmbg.png', to: 'images/logo.webp', width: 480, quality: 90 },
  // 360° aurora over Talkeetna, Alaska (https://unsplash.com/photos/IuyhXAia8EA), 6000x3000 as shipped.
  { from: 'img/observatory/img-aurora360-1.jpg', to: 'textures/pano-aurora.webp', width: 4096, height: 2048, quality: 82 },
  // Card thumbnail: the middle of the same photo, cropped to 16:9.
  { from: 'img/observatory/img-aurora360-1.jpg', to: 'images/pano-aurora-thumb.webp', width: 800, height: 450, quality: 80 },

  // Pictures hanging in the museum's gallery. Several were saved with white or black bars at the
  // sides (screen captures); `trim` cuts those off.
  { from: 'img/museum/img-EagleNebula.png', to: 'images/gallery/eagle-nebula.webp', width: 1280, quality: 86, trim: true },
  { from: 'img/museum/img-GalaxyClusterSDSSJ1531+3414.jpg', to: 'images/gallery/sdss-j1531.webp', width: 1280, quality: 86, trim: true },
  // The fish head nebula is not built here. The 2022 picture was a photographer's copyrighted work,
  // so images/gallery/fishhead-nebula.webp was made by hand from a CC0 photograph on Wikimedia
  // Commons (named in ASSETS.md): the original cut to { left: 0, top: 92, width: 3094, height: 2578 },
  // then 1280 wide at quality 86 like the others.
  { from: 'img/museum/img-Horsehead nebula.jpg', to: 'images/gallery/horsehead-nebula.webp', width: 1280, quality: 86 },
  { from: 'img/museum/img-Bubble Nebula(NGC7635).png', to: 'images/gallery/bubble-nebula.webp', width: 1280, quality: 86, trim: true },
  { from: 'img/museum/img-Supernova.jpg', to: 'images/gallery/m82.webp', width: 1280, quality: 86 },
  { from: 'img/museum/img-Rose Arp 273,UGC 1810.png', to: 'images/gallery/arp-273.webp', width: 1280, quality: 86, trim: true },
  { from: 'img/museum/img-Ring Nebula, M57, NGC 6720.png', to: 'images/gallery/ring-nebula.webp', width: 1280, quality: 86, trim: true },
  { from: "img/museum/img-Rubin's galaxy UGC 2885.png", to: 'images/gallery/rubin-galaxy.webp', width: 1280, quality: 86, trim: true },
  { from: 'img/museum/img-V838 Monocerotis.jpg', to: 'images/gallery/v838-mon.webp', width: 1280, quality: 86 },
]

const mb = (bytes) => (bytes / 1048576).toFixed(2).padStart(6)

/**
 * Removes geometry that can never be seen: nodes collapsed to zero scale (leftover scatter templates)
 * and, where several meshes occupy exactly the same box, all but the last one. Drawn on top of each
 * other they only produce z-fighting once the meshes are merged.
 */
function dropHiddenGeometry(doc) {
  const lastAt = new Map()
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue
    if (node.getWorldScale().every((value) => Math.abs(value) < 1e-6)) {
      node.dispose()
      continue
    }
    const { min, max } = getBounds(node)
    const key = [...min, ...max].map((value) => value.toFixed(2)).join(' ')
    lastAt.get(key)?.setMesh(null)
    lastAt.set(key, node)
  }
}

const AXES = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] }

/**
 * Cuts a flat face into triangles, as corner numbers. Faces of more than three corners may be
 * hollowed on one side (the stones round an arch), so they are looked at flat on and ear-clipped.
 */
function triangulate(points) {
  if (points.length === 3) return [[0, 1, 2]]
  // Newell's method: the normal of a polygon, whatever its shape.
  const normal = [0, 0, 0]
  points.forEach(([x, y, z], index) => {
    const [nx, ny, nz] = points[(index + 1) % points.length]
    normal[0] += (y - ny) * (z + nz)
    normal[1] += (z - nz) * (x + nx)
    normal[2] += (x - nx) * (y + ny)
  })
  // Looking along the axis the face points along most, the other two axes show its outline.
  const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)))
  const [u, v] = [0, 1, 2].filter((other) => other !== axis)
  const outline = points.map((point) => new Vector2(point[u], point[v]))
  // Each triangle keeps the way round of the face it was cut from.
  return ShapeUtils.triangulateShape(outline, []).map(([a, b, c]) => {
    const [ab, ac] = [b, c].map((corner) => points[corner].map((value, i) => value - points[a][i]))
    const facing = (ab[1] * ac[2] - ab[2] * ac[1]) * normal[0] + (ab[2] * ac[0] - ab[0] * ac[2]) * normal[1] + (ab[0] * ac[1] - ab[1] * ac[0]) * normal[2]
    return facing < 0 ? [a, c, b] : [a, b, c]
  })
}

/**
 * Reads a Wavefront .obj and its .mtl: positions, normals and one flat colour per material, which is
 * all that Blender's export of an untextured model holds.
 */
function readObj(path) {
  const colours = new Map()
  let material = null
  for (const line of readFileSync(path.replace(/\.obj$/, '.mtl'), 'utf8').split('\n')) {
    const [word, ...rest] = line.trim().split(/\s+/)
    if (word === 'newmtl') material = rest.join(' ')
    // Blender 2.7 wrote each colour multiplied by the material's diffuse intensity, 0.8 unless changed.
    else if (word === 'Kd' && material) colours.set(material, rest.map((value) => Math.min(1, Number(value) / 0.8)))
  }

  const positions = []
  const normals = []
  /** @type {Map<string, { position: number[], normal: number[] }>} */
  const groups = new Map()
  let group = null
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const [word, ...rest] = line.trim().split(/\s+/)
    if (word === 'v') positions.push(rest.map(Number))
    else if (word === 'vn') normals.push(rest.map(Number))
    else if (word === 'usemtl') {
      const name = rest.join(' ')
      if (!groups.has(name)) groups.set(name, { position: [], normal: [] })
      group = groups.get(name)
    } else if (word === 'f') {
      const corners = rest.map((corner) => {
        const [v, , n] = corner.split('/')
        return [positions[v - 1], normals[n - 1]]
      })
      for (const triangle of triangulate(corners.map(([position]) => position))) {
        for (const index of triangle) {
          group.position.push(...corners[index][0])
          group.normal.push(...corners[index][1])
        }
      }
    }
  }

  const doc = new Document()
  const buffer = doc.createBuffer()
  const mesh = doc.createMesh(basename(path, '.obj'))
  for (const [name, { position, normal }] of groups) {
    const primitive = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(position)).setBuffer(buffer))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(normal)).setBuffer(buffer))
      .setMaterial(doc.createMaterial(name).setBaseColorFactor([...(colours.get(name) ?? [1, 1, 1]), 1]).setRoughnessFactor(0.8).setMetallicFactor(0))
    mesh.addPrimitive(primitive)
  }
  doc.createScene().addChild(doc.createNode(mesh.getName()).setMesh(mesh))
  return doc
}

/** Reads a file, without the Draco compression some of them come with: the output gets meshopt instead. */
async function read(io, path) {
  const doc = path.endsWith('.obj') ? readObj(path) : await io.read(path)
  doc.setLogger({ debug() {}, info() {}, warn() {}, error: console.error })
  for (const extension of doc.getRoot().listExtensionsUsed()) {
    if (extension.extensionName === 'KHR_draco_mesh_compression') extension.dispose()
  }
  return doc
}

/** Lays the scenes of other files over the first scene of `doc`, each where its own file put it. */
async function addParts(io, doc, paths) {
  const root = doc.getRoot()
  const [scene] = root.listScenes()
  for (const path of paths) mergeDocuments(doc, await read(io, path))
  for (const other of root.listScenes().slice(1)) {
    for (const child of other.listChildren()) {
      other.removeChild(child)
      scene.addChild(child)
    }
    other.dispose()
  }
  // One file's worth of data again, as a .glb requires.
  await doc.transform(unpartition())
}

function removeMaterials(doc, pattern) {
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      if (pattern.test(primitive.getMaterial()?.getName() ?? '')) primitive.dispose()
    }
  }
}

function paintMaterials(doc, paint) {
  const seen = new Set()
  for (const material of doc.getRoot().listMaterials()) {
    const colours = paint[material.getName()]
    if (!colours) continue
    seen.add(material.getName())
    // Colours are written the way they look (sRGB); the file wants them linear.
    const { r, g, b } = new Color(colours.color)
    material.setBaseColorFactor([r, g, b, 1]).setRoughnessFactor(colours.roughness ?? 0.8).setMetallicFactor(colours.metalness ?? 0)
  }
  const missing = Object.keys(paint).filter((name) => !seen.has(name))
  if (missing.length) throw new Error(`No material to paint: ${missing.join(', ')}`)
}

/** Turns, sizes and moves the whole scene by hanging it under one new node. */
function place(doc, { facing, longest, anchor }) {
  const [scene] = doc.getRoot().listScenes()
  const holder = doc.createNode('placed')
  for (const child of scene.listChildren()) {
    scene.removeChild(child)
    holder.addChild(child)
  }
  scene.addChild(holder)

  if (facing) {
    const forward = new Vector3(...AXES[facing.forward])
    const up = new Vector3(...AXES[facing.up])
    const right = new Vector3().crossVectors(up, forward)
    // Rows: where a point ends up along x (its right), y (its top) and z (its nose).
    const turn = new Matrix4().set(right.x, right.y, right.z, 0, up.x, up.y, up.z, 0, forward.x, forward.y, forward.z, 0, 0, 0, 0, 1)
    holder.setRotation(new Quaternion().setFromRotationMatrix(turn).toArray())
  }
  if (longest) {
    const { min, max } = getBounds(scene)
    const scale = longest / Math.max(...max.map((value, axis) => value - min[axis]))
    holder.setScale([scale, scale, scale])
  }
  if (anchor) {
    const { min, max } = getBounds(scene)
    holder.setTranslation(min.map((value, axis) => -(value + anchor[axis] * (max[axis] - value))))
  }
}

/** @param {ModelJob} options */
async function optimizeModel(io, options) {
  const { from, to, dir = LEGACY, simplify: doSimplify = true, quantize = true, dropHidden = false, textureSize = TEXTURE_SIZE, animated = false } = options
  const input = joinPath(dir, from)
  const output = joinPath(ROOT, 'public', to)
  mkdirSync(dirname(output), { recursive: true })

  const doc = await read(io, input)
  if (options.parts) await addParts(io, doc, options.parts.map((part) => joinPath(dir, part)))
  const root = doc.getRoot()
  // Most models stand still in the scenes (anything that turns is turned in code), and several carry
  // stray camera or light tracks from the tool they were exported with.
  if (!animated) {
    for (const animation of root.listAnimations()) {
      // A part that a channel still points at counts as animated, and is never merged with the others.
      if (options.mergeAnimated) {
        for (const channel of animation.listChannels()) channel.dispose()
        for (const sampler of animation.listSamplers()) sampler.dispose()
      }
      animation.dispose()
    }
  } else if (options.clips) {
    const kept = root.listAnimations().filter((animation) => options.clips.includes(animation.getName()))
    if (kept.length !== options.clips.length) throw new Error(`${from} has no animation named ${options.clips.join(' or ')}`)
    for (const animation of root.listAnimations()) {
      if (kept.includes(animation)) continue
      for (const channel of animation.listChannels()) channel.dispose()
      for (const sampler of animation.listSamplers()) sampler.dispose()
      animation.dispose()
    }
  }
  if (options.dropNodes) {
    const dropped = root.listNodes().filter((node) => options.dropNodes.test(node.getName()))
    if (!dropped.length) throw new Error(`${from} has no node named ${options.dropNodes}`)
    for (const node of dropped) {
      node.traverse((child) => child !== node && child.dispose())
      node.dispose()
    }
  }
  for (const camera of root.listCameras()) camera.dispose()
  if (dropHidden) dropHiddenGeometry(doc)
  if (options.without) removeMaterials(doc, options.without)
  if (options.paint) paintMaterials(doc, options.paint)
  if (options.facing || options.longest || options.anchor) place(doc, options)

  // Merging meshes would break a rig, so animated models skip that step.
  const transforms = [metalRough(), dedup()]
  if (options.palette) {
    // The palette only gathers plain colours: a specular tint would keep the materials apart.
    for (const extension of root.listExtensionsUsed()) if (extension.extensionName === 'KHR_materials_specular') extension.dispose()
    transforms.push(palette({ min: 2 }))
  }
  if (!animated) transforms.push(flatten(), join())
  transforms.push(weld())
  if (doSimplify) {
    const { ratio = 0, error = 0.0001 } = doSimplify === true ? {} : doSimplify
    transforms.push(simplify({ simplifier: MeshoptSimplifier, ratio, error }))
  }
  transforms.push(prune())
  if (!options.keepTextures) {
    // A palette is a few exact pixels: it stays as it is.
    transforms.push(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [textureSize, textureSize], quality: 80, pattern: /^(?!Palette)/ }))
  }
  if (quantize) transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  await doc.transform(...transforms)
  await io.write(output, doc)

  const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives())
  const triangles = Math.round(primitives.reduce((n, primitive) => n + (primitive.getIndices()?.getCount() ?? 0) / 3, 0))
  console.log(
    `${mb(statSync(input).size)} MB -> ${mb(statSync(output).size)} MB  ${String(primitives.length).padStart(3)} draw calls  ${String(triangles).padStart(6)} triangles  ${to}`,
  )
}

async function optimizeImage({ from, to, width, height, quality, trim = false }) {
  const input = joinPath(LEGACY, from)
  const output = joinPath(ROOT, 'public', to)
  mkdirSync(dirname(output), { recursive: true })
  // Without a height the aspect ratio is kept; with both, the image is cropped to fit (sharp's default).
  // Small originals are never scaled up.
  let image = sharp(input)
  // Removes the uniform border, judged by the colour of the top-left pixel.
  if (trim) image = image.trim({ threshold: 12 })
  await image.resize(width, height, { withoutEnlargement: true }).webp({ quality }).toFile(output)
  console.log(`${mb(statSync(input).size)} MB -> ${mb(statSync(output).size)} MB                 ${to}`)
}

if (!existsSync(LEGACY)) {
  console.error(`Legacy assets not found at ${LEGACY}\nClone the 2022 repository next to this one or set LEGACY_ASSETS.`)
  process.exit(1)
}

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
  'draco3d.decoder': await draco3d.createDecoderModule(),
})

// `pnpm assets <word>` builds only the outputs with that word in their path.
const only = process.argv[2]
for (const model of MODELS) if (!only || model.to.includes(only)) await optimizeModel(io, model)
for (const image of IMAGES) if (!only || image.to.includes(only)) await optimizeImage(image)
