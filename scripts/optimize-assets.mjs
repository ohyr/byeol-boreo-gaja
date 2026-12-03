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
import { Color, Euler, MathUtils, Matrix4, Quaternion, ShapeUtils, Vector2, Vector3 } from 'three'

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

/** Skin, eyes and brows as the packs have them. Everything painted here is matt. */
const SKIN = '#cdac85'
const DARK_BROWN = '#352921'

/**
 * The four villagers who are people: which of the packs' characters each is, and its colours by
 * the packs' material names.
 */
const PEOPLE = [
  {
    // 오박사: the man in a suit, as a professor: the jacket becomes a white coat and the hair goes grey.
    from: 'ultimate-modular-men/business-man.glb',
    to: 'npc-observatory.glb',
    paint: {
      'Suit_Body/Suit': { color: '#eeede6' },
      Suit: { color: '#3b4252' },
      White: { color: '#bfd2e8' },
      Tie: { color: '#2c3e66' },
      Black: { color: '#252525' },
      Skin: { color: '#b99b78' },
      Hair: { color: '#b9b6ae' },
      Eyebrows: { color: '#8d8a84' },
      Eye: { color: '#30251e' },
    },
  },
  {
    // 박배우: the woman in an evening dress. Her left arm is bent up to her chest, where the scene
    // gives her a book to hold.
    from: 'ultimate-modular-women/woman-formal.glb',
    to: 'npc-library.glb',
    paint: {
      Skin: { color: SKIN },
      Red: { color: '#682714' },
      Brown: { color: DARK_BROWN },
      LimeGreen: { color: '#3f7350' },
      Gold: { color: '#c79a4c', roughness: 0.45, metalness: 0.5 },
    },
    bend: { 'UpperArm.L': [0, 70, 0], 'LowerArm.L': [0, 0, -108] },
  },
  {
    // 윤쿼카: the woman in a T-shirt, in a quokka's browns. The scene gives her the ears.
    from: 'ultimate-modular-women/woman-casual.glb',
    to: 'npc-museum.glb',
    paint: {
      White: { color: '#efe6d2' },
      Skin: { color: SKIN },
      Grey: { color: '#4a3b30' },
      Hair_Blond: { color: '#8f5a33' },
      Hair_Brown: { color: '#40372d' },
      Brown: { color: DARK_BROWN },
      Orange: { color: '#7b4a2b' },
    },
  },
  {
    // 이빙빙: the astronaut, helmet on, in a white suit with orange trim.
    from: 'ultimate-modular-men/astronaut.glb',
    to: 'npc-spaceship.glb',
    paint: {
      SciFi_Light: { color: '#eceff2' },
      SciFi_Main: { color: '#aab4c0' },
      SciFi_MainDark: { color: '#5d6976' },
      SciFi_Light_Accent: { color: '#e2772f' },
      Grey: { color: '#18202b', roughness: 0.3, metalness: 0.3 },
    },
  },
]

/**
 * @typedef {object} ModelJob
 * @property {string} from
 * @property {string} to
 * @property {string} [dir] where `from` is; the legacy assets unless given
 * @property {string[]} [parts] more files laid over the first one, all at their own origin (kit parts)
 * @property {boolean | { ratio: number, error: number }} [simplify]
 * @property {number} [textureSize]
 * @property {boolean} [animated]
 * @property {string[]} [clips] of an animated model: the animations that are kept; all of them unless given
 * @property {RegExp} [dropNodes] nodes left out, with everything under them
 * @property {boolean} [keepTextures] textures stay as they are: a palette of a few pixels would smear as WebP
 * @property {boolean} [mergeAnimated] the file animates its parts one by one: without this they stay separate
 *   meshes even after the animations are dropped (as the parts of Lodos do)
 * @property {RegExp} [without] materials whose triangles are left out; triangles with no material count as ''
 * @property {Record<string, { color: string, roughness?: number, metalness?: number }>} [paint] new colours, by material name;
 *   "node/material" paints the material only where the node of that name wears it
 * @property {Record<string, [number, number, number]>} [bend] of an animated model: bones turned this far (degrees about
 *   their own x, y and z) on top of whatever the kept clips do with them
 * @property {boolean} [palette] flat colours only: gathers them into one small texture, so the model is one draw call
 * @property {{ forward: string, up: string }} [facing] which way the model's nose and top point ('+x', '-z', ...); it is turned to face +z, top up
 * @property {number} [longest] the model is scaled until its longest side is this long
 * @property {[number, number, number]} [anchor] the point of its bounding box that becomes the origin: [0.5, 0, 0.5] is the middle of the underside
 */

/** @type {ModelJob[]} */
const MODELS = [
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
  // The rabbit is rigged and plays a looping clip: its skeleton and animation must survive. Its
  // right arm, which the clip leaves alone, is turned forward to hold the pestle of its mortar
  // (both built in code: src/scenes/moon/rice-cake-mill.ts).
  {
    from: 'model/moon/mdl-rabbit.glb',
    to: 'models/moon/rabbit.glb',
    simplify: false,
    animated: true,
    bend: { Character2_RightArm_016: [0, 50, 0] },
  },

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
  // The rabbit is coloured from a palette texture of a few pixels, which is left alone.
  {
    dir: SOURCES,
    from: 'quaternius/ultimate-monsters/Bunny.gltf',
    to: 'models/world/npc-horoscope.glb',
    simplify: false,
    animated: true,
    clips: ['Idle'],
    keepTextures: true,
  },
  // The other four are people from the two Ultimate Modular packs, in plain colours with no
  // texture. Each is given the colours of the villager it plays.
  ...PEOPLE.map(({ from, to, paint, bend }) => ({
    dir: SOURCES,
    from: `quaternius/${from}`,
    to: `models/world/${to}`,
    simplify: false,
    animated: true,
    clips: ['CharacterArmature|Idle'],
    paint,
    bend,
  })),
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

  // --- From Poly Haven (CC0), read from assets-src/.

  // A boulder for the moon, scanned from a real stone: one unit across, standing on its origin. The
  // scene scatters over a hundred copies of it at many sizes. The file holds the stone four times,
  // from fine to coarse; the coarsest is plenty for that.
  {
    dir: SOURCES,
    from: 'polyhaven/moon_rock_01/moon_rock_01_1k.gltf',
    to: 'models/moon/rock.glb',
    dropNodes: /_LOD[012]$/,
    simplify: false,
    textureSize: 512,
    longest: 1,
    anchor: [0.5, 0, 0.5],
  },
]

/**
 * Where the open sky of the "Lakeside Night" photo ends, as [u, v] pairs going round it: u is the
 * way round (0 to 1), v the way down (0 is straight up, 0.5 the horizon). Below this line stand
 * the trees, banks and hills of the lakeside. Measured from the photo, with room to spare.
 */
const LAKESIDE_SKYLINE = [
  [0, 0.255], [0.03, 0.3], [0.09, 0.32], [0.14, 0.36], [0.18, 0.42], [0.205, 0.465], [0.33, 0.47],
  [0.345, 0.488], [0.515, 0.488], [0.53, 0.44], [0.565, 0.44], [0.58, 0.39], [0.63, 0.39],
  [0.645, 0.455], [0.735, 0.455], [0.75, 0.3], [0.795, 0.3], [0.805, 0.245], [0.86, 0.245],
  [0.875, 0.255], [1, 0.255],
] // prettier-ignore

/** @type {{ from: string, to: string, dir?: string, width: number, height?: number, quality: number, trim?: boolean, night?: { glow: number, turn: number, skyline: number[][] }, optional?: boolean }[]} */
const IMAGES = [
  // The dust of the moon, from Poly Haven's "Moon Meteor 01" (CC0): its colour, and the small
  // dents and grains of its surface. Both are tiled over the terrain, which is built in code.
  { dir: SOURCES, from: 'polyhaven/moon_meteor_01/moon_meteor_01_diff_2k.jpg', to: 'textures/moon/dust-color.webp', width: 1024, quality: 80 },
  { dir: SOURCES, from: 'polyhaven/moon_meteor_01/moon_meteor_01_nor_gl_2k.jpg', to: 'textures/moon/dust-normal.webp', width: 1024, quality: 90 },

  // The town's sky, from Poly Haven's "Lakeside Night" (CC0): a lake under the stars with the last
  // light on the horizon, 8192x4096. The original is 38 MB and is not kept in the repository, so
  // this is skipped when it is missing. To build it again, save
  // https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/lakeside_night.jpg
  // (md5 930c5c7556cb1a83c855eae35d4e9718) where `from` says.
  // Only the photo's sky is used: its stars, its Milky Way and the glow. See `nightSky`.
  {
    dir: SOURCES,
    from: 'polyhaven/lakeside_night/lakeside_night.jpg',
    to: 'textures/sky-world.webp',
    width: 4096,
    height: 2048,
    quality: 90,
    optional: true,
    // The glow is at 0.39 of the way round the photo, and is turned to where it lay in the 2022 sky.
    night: { glow: 0.39, turn: 0.36, skyline: LAKESIDE_SKYLINE },
  },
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
  const painted = (material, colours) => {
    // Colours are written the way they look (sRGB); the file wants them linear.
    const { r, g, b } = new Color(colours.color)
    return material.setBaseColorFactor([r, g, b, 1]).setRoughnessFactor(colours.roughness ?? 0.8).setMetallicFactor(colours.metalness ?? 0)
  }
  // "node/material" first: that part gets a copy of the material under a name of its own, which
  // the plain names below do not touch.
  for (const node of doc.getRoot().listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const material = primitive.getMaterial()
      const key = `${node.getName()}/${material?.getName()}`
      if (!material || !paint[key]) continue
      seen.add(key)
      primitive.setMaterial(painted(material.clone().setName(key), paint[key]))
    }
  }
  for (const material of doc.getRoot().listMaterials()) {
    const colours = paint[material.getName()]
    if (!colours || material.getName().includes('/')) continue
    seen.add(material.getName())
    painted(material, colours)
  }
  const missing = Object.keys(paint).filter((name) => !seen.has(name))
  if (missing.length) throw new Error(`No material to paint: ${missing.join(', ')}`)
}

/** Turns bones about their own axes, in every key of every clip that moves them. */
function bendBones(doc, bend) {
  const root = doc.getRoot()
  for (const [name, degrees] of Object.entries(bend)) {
    const bone = root.listNodes().find((node) => node.getName() === name)
    if (!bone) throw new Error(`No bone to bend: ${name}`)
    const turn = new Quaternion().setFromEuler(new Euler(...degrees.map(MathUtils.degToRad)))
    const turned = (rotation) => new Quaternion(...rotation).multiply(turn).toArray()
    bone.setRotation(turned(bone.getRotation()))
    for (const animation of root.listAnimations()) {
      for (const channel of animation.listChannels()) {
        if (channel.getTargetNode() !== bone || channel.getTargetPath() !== 'rotation') continue
        const sampler = channel.getSampler()
        if (sampler.getInterpolation() === 'CUBICSPLINE') throw new Error(`${name} turns along a spline: its keys cannot be bent one by one`)
        // The clips of one file may share their key data: this one gets its own before it is changed.
        const keys = sampler.getOutput().clone()
        for (let key = 0; key < keys.getCount(); key++) keys.setElement(key, turned(keys.getElement(key, [])))
        sampler.setOutput(keys)
      }
    }
  }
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
  const { from, to, dir = LEGACY, simplify: doSimplify = true, textureSize = TEXTURE_SIZE, animated = false } = options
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
  if (options.without) removeMaterials(doc, options.without)
  if (options.paint) paintMaterials(doc, options.paint)
  if (options.bend) bendBones(doc, options.bend)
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
  transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  await doc.transform(...transforms)
  await io.write(output, doc)

  const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives())
  const triangles = Math.round(primitives.reduce((n, primitive) => n + (primitive.getIndices()?.getCount() ?? 0) / 3, 0))
  console.log(
    `${mb(statSync(input).size)} MB -> ${mb(statSync(output).size)} MB  ${String(primitives.length).padStart(3)} draw calls  ${String(triangles).padStart(6)} triangles  ${to}`,
  )
}

/**
 * Makes the town's night sky from a 360° photo taken at a lakeside with a long exposure, which is
 * as bright as dusk and has trees and banks standing all round.
 *
 * - The photo is deepened into a night: dark and middling tones go down and toward blue, bright
 *   ones (the stars, the glow on the horizon) keep their light and their warmth.
 * - Everything below `skyline` is painted over with the sky beside it, so the horizon is open.
 * - Away from the glow, the lower sky is a plain night of the photo's own colours with stars
 *   drawn in, so the glow lies in one direction only.
 * - Below the horizon is dark land with low hills.
 * - The whole is turned by `turn` of a full circle.
 *
 * @param {Buffer} photo RGB, one byte per channel
 * @param {Buffer} soft the same picture blurred, so that its stars are gone
 * @param {{ glow: number, turn: number, skyline: number[][] }} options `glow` is where the glow is, as part of the way round
 */
async function nightSky(photo, soft, width, height, { glow, turn, skyline }) {
  const smooth = (from, to, value) => {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
    return t * t * (3 - 2 * t)
  }
  const lerp = (a, b, t) => a + (b - a) * t
  const horizon = height / 2

  // The row where the open sky ends, for every column.
  const line = new Float32Array(width)
  for (let x = 0; x < width; x++) {
    const u = x / width
    let k = 0
    while (k + 2 < skyline.length && skyline[k + 1][0] <= u) k++
    const [u0, v0] = skyline[k]
    const [u1, v1] = skyline[k + 1]
    line[x] = lerp(v0, v1, (u - u0) / (u1 - u0)) * height
  }

  // The photo with everything below the skyline painted over: along each row, the colour of the
  // open sky at one side is carried across to the colour at the other.
  const filled = Buffer.from(soft)
  for (let y = Math.floor(Math.min(...line)); y < horizon; y++) {
    const blocked = (x) => y >= line[((x % width) + width) % width]
    let start = 0
    while (start < width && blocked(start)) start++
    if (start === width) {
      filled.copy(filled, y * width * 3, (y - 1) * width * 3, y * width * 3)
      continue
    }
    for (let x = start; x < start + width; x++) {
      if (!blocked(x)) continue
      let end = x
      while (blocked(end)) end++
      const before = (y * width + ((x - 20 + width) % width)) * 3
      const after = (y * width + ((end + 20) % width)) * 3
      for (let at = x; at < end; at++) {
        const to = (y * width + (at % width)) * 3
        for (let c = 0; c < 3; c++) filled[to + c] = lerp(soft[before + c], soft[after + c], (at - x + 0.5) / (end - x))
      }
      x = end
    }
  }
  const paint = await sharp(filled, { raw: { width, height, channels: 3 } }).blur(10).raw().toBuffer()

  /** A colour of the photo (0 to 1) as it is at night. */
  const atNight = (r, g, b) => {
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b
    const gain = Math.min(1, 1.6 * light ** 2.8) / Math.max(light, 1e-4)
    const warm = smooth(0.45, 0.8, light)
    return [Math.min(1, r * gain * (0.55 + 0.55 * warm)), Math.min(1, g * gain * (0.8 + 0.2 * warm)), Math.min(1, b * gain * (1.6 - 0.7 * warm))]
  }

  // The plain night, row by row: the colour of the photo's own upper sky, carried on down to a
  // paler blue at the horizon.
  const join = Math.round(0.22 * height)
  const plain = new Float32Array((horizon + 1) * 3)
  for (let y = 0; y <= horizon; y++) {
    if (y <= join) {
      const sum = [0, 0, 0]
      for (let x = 0; x < width; x += 4) {
        const from = (y * width + x) * 3
        const colour = atNight(soft[from] / 255, soft[from + 1] / 255, soft[from + 2] / 255)
        for (let c = 0; c < 3; c++) sum[c] += colour[c]
      }
      for (let c = 0; c < 3; c++) plain[y * 3 + c] = sum[c] / (width / 4)
    } else {
      const low = [0.12, 0.19, 0.42]
      for (let c = 0; c < 3; c++) plain[y * 3 + c] = lerp(plain[join * 3 + c], low[c], ((y - join) / (horizon - join)) ** 1.5)
    }
  }

  // Stars for the plain night: many faint ones and a few bright, always the same ones.
  let state = 20220520
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const stars = new Float32Array(width * horizon)
  for (let n = 0; n < 11000; n++) {
    const x = random() * width
    const y = (0.12 + random() * 0.38) * height
    const bright = 0.05 + 0.95 * random() ** 10
    const size = 0.45 + bright * 0.6
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const px = Math.round(x) + dx
        const py = Math.round(y) + dy
        if (py < 0 || py >= horizon) continue
        stars[py * width + ((px + width) % width)] += bright * Math.exp(-((px - x) ** 2 + (py - y) ** 2) / (2 * size * size))
      }
    }
  }

  /** How high the dark hills stand above the horizon, as part of the picture's height. */
  const hills = (u) => {
    const wave = (times, shift) => Math.sin(2 * Math.PI * (times * u + shift))
    return 0.0075 + 0.0035 * wave(3, 0.1) + 0.0025 * wave(7, 0.6) + 0.0015 * wave(13, 0.3) + 0.001 * wave(29, 0.8)
  }

  const out = Buffer.alloc(photo.length)
  const shift = Math.round(turn * width)
  for (let y = 0; y < height; y++) {
    const v = y / height
    for (let x = 0; x < width; x++) {
      const u = x / width
      const to = (y * width + ((x + shift) % width)) * 3
      if (v >= 0.5 - hills(u)) {
        const deep = smooth(0.5, 0.75, v)
        out[to] = lerp(7, 3, deep)
        out[to + 1] = lerp(10, 5, deep)
        out[to + 2] = lerp(22, 12, deep)
        continue
      }
      const from = (y * width + x) * 3
      // the photo, fading into the painted-over sky a little above the skyline
      const painted = smooth(line[x] - 110, line[x], y)
      const seen = atNight(
        lerp(photo[from], paint[from], painted) / 255,
        lerp(photo[from + 1], paint[from + 1], painted) / 255,
        lerp(photo[from + 2], paint[from + 2], painted) / 255,
      )
      const away = Math.min(Math.abs(u - glow), 1 - Math.abs(u - glow))
      const plainness = smooth(0.06, 0.4, away) * smooth(0.08, 0.34, v)
      // stars dim toward the horizon
      const star = stars[y * width + x] * smooth(0.5, 0.4, v)
      for (let c = 0; c < 3; c++) {
        const night = plain[y * 3 + c] + star * (c === 2 ? 1 : 0.92)
        out[to + c] = Math.min(255, lerp(seen[c], night, plainness) * 255)
      }
    }
  }
  return out
}

async function optimizeImage({ from, to, dir = LEGACY, width, height, quality, trim = false, night, optional = false }) {
  const input = joinPath(dir, from)
  const output = joinPath(ROOT, 'public', to)
  if (optional && !existsSync(input)) {
    console.log(`skipped: ${from} is not downloaded      ${to}`)
    return
  }
  mkdirSync(dirname(output), { recursive: true })
  // Without a height the aspect ratio is kept; with both, the image is cropped to fit (sharp's default).
  // Small originals are never scaled up.
  let image = sharp(input)
  // Removes the uniform border, judged by the colour of the top-left pixel.
  if (trim) image = image.trim({ threshold: 12 })
  image = image.resize(width, height, { withoutEnlargement: true })
  if (night) {
    const sized = image.removeAlpha()
    const { data, info } = await sized.clone().raw().toBuffer({ resolveWithObject: true })
    const soft = await sized.clone().blur(8).raw().toBuffer()
    image = sharp(await nightSky(data, soft, info.width, info.height, night), { raw: { width: info.width, height: info.height, channels: 3 } })
  }
  await image.webp({ quality }).toFile(output)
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
