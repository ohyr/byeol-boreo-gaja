// Builds the optimized, web-ready assets in public/ from the legacy project's raw assets.
//
//   pnpm assets                      # reads ../byeolboleogaja/frontend/src/assets
//   LEGACY_ASSETS=/path pnpm assets  # or point at another checkout of the 2022 repository
//
// The outputs are committed, so this only needs to run when the list below changes.
// Pipeline per model: spec/gloss -> metal/rough, merge meshes, weld, simplify (lossless-ish),
// WebP textures capped at TEXTURE_SIZE, meshopt compression.

import { existsSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join as joinPath, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  dedup,
  flatten,
  getBounds,
  join,
  meshopt,
  metalRough,
  prune,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LEGACY = resolve(ROOT, process.env.LEGACY_ASSETS ?? '../byeolboleogaja/frontend/src/assets')
const TEXTURE_SIZE = 1024

/** @type {{ from: string, to: string, simplify?: boolean, quantize?: boolean, dropHidden?: boolean, textureSize?: number, animated?: boolean }[]} */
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
  { from: 'model/world/mdl-library.glb', to: 'models/world/library.glb' },
  { from: 'model/world/mdl-observatory.glb', to: 'models/world/observatory.glb' },
  { from: 'model/world/mdl-spaceship.glb', to: 'models/world/spaceship.glb' },
  { from: 'model/world/mdl-museum.glb', to: 'models/world/museum.glb' },
  { from: 'model/world/mdl-satellite.glb', to: 'models/world/satellite.glb' },
  { from: 'model/world/mdl-witchhouse.glb', to: 'models/world/witch-house.glb' },
  { from: 'model/world/mdl-npc-1.glb', to: 'models/world/npc-observatory.glb' },
  { from: 'model/world/mdl-npc-2.glb', to: 'models/world/npc-library.glb' },
  { from: 'model/world/mdl-npc-3.glb', to: 'models/world/npc-museum.glb' },
  { from: 'model/world/mdl-npc-4.glb', to: 'models/world/npc-spaceship.glb' },
  { from: 'model/world/mdl-npc-5.glb', to: 'models/world/npc-horoscope.glb' },
  { from: 'model/world/mdl-exclamation-mark.glb', to: 'models/world/exclamation-mark.glb' },

  // Museum, first floor: six space telescopes and the furniture around them.
  { from: 'model/museum/mdl-hubble.glb', to: 'models/museum/hubble.glb' },
  { from: 'model/museum/mdl-james.glb', to: 'models/museum/jwst.glb' },
  { from: 'model/museum/mdl-chandra.glb', to: 'models/museum/chandra.glb' },
  { from: 'model/museum/mdl-spitzer.glb', to: 'models/museum/spitzer.glb' },
  { from: 'model/museum/mdl-fermi.glb', to: 'models/museum/fermi.glb' },
  { from: 'model/museum/mdl-kepler.glb', to: 'models/museum/kepler.glb' },
  { from: 'model/museum/mdl-fence.glb', to: 'models/museum/fence.glb' },
  { from: 'model/museum/mdl-elevator.glb', to: 'models/museum/elevator.glb' },
  { from: 'model/museum/mdl-exit.glb', to: 'models/museum/exit-sign.glb' },
  // Second floor. The hall's lighting is baked into one big texture, so it keeps more pixels.
  { from: 'model/museum/mdl-gallery.glb', to: 'models/museum/gallery.glb', textureSize: 2048 },
  // Behind one of the gallery's pictures: a galaxy made of points, and the ship that flies back.
  { from: 'model/museum/mdl-rubin.glb', to: 'models/museum/galaxy.glb', simplify: false },
  { from: 'model/museum/mdl-spaceship.glb', to: 'models/museum/lodos.glb' },

  // The moon. The terrain is one big textured mesh seen up close, so it keeps a larger texture.
  { from: 'model/moon/mdl-moon-ground.glb', to: 'models/moon/ground.glb', simplify: false, textureSize: 2048 },
  // The rabbit is rigged and plays a looping clip: its skeleton and animation must survive.
  { from: 'model/moon/mdl-rabbit.glb', to: 'models/moon/rabbit.glb', simplify: false, animated: true },
  { from: 'model/moon/mdl-flag.glb', to: 'models/moon/flag.glb' },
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

async function optimizeModel(io, options) {
  const { from, to, simplify: doSimplify = true, quantize = true, dropHidden = false, textureSize = TEXTURE_SIZE, animated = false } = options
  const input = joinPath(LEGACY, from)
  const output = joinPath(ROOT, 'public', to)
  mkdirSync(dirname(output), { recursive: true })

  const doc = await io.read(input)
  doc.setLogger({ debug() {}, info() {}, warn() {}, error: console.error })
  const root = doc.getRoot()
  // Most models stand still in the scenes (anything that turns is turned in code), and several carry
  // stray camera or light tracks from the tool they were exported with.
  if (!animated) for (const animation of root.listAnimations()) animation.dispose()
  for (const camera of root.listCameras()) camera.dispose()
  if (dropHidden) dropHiddenGeometry(doc)

  // Merging meshes would break a rig, so animated models skip that step.
  const transforms = animated ? [metalRough(), dedup(), weld()] : [metalRough(), dedup(), flatten(), join(), weld()]
  if (doSimplify) transforms.push(simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: 0.0001 }))
  transforms.push(
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [textureSize, textureSize], quality: 80 }),
  )
  if (quantize) transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  await doc.transform(...transforms)
  await io.write(output, doc)

  const primitives = root.listMeshes().reduce((n, mesh) => n + mesh.listPrimitives().length, 0)
  console.log(`${mb(statSync(input).size)} MB -> ${mb(statSync(output).size)} MB  ${String(primitives).padStart(3)} draw calls  ${to}`)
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
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

for (const model of MODELS) await optimizeModel(io, model)
for (const image of IMAGES) await optimizeImage(image)
