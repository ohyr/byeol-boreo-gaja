import { useTexture } from '@react-three/drei'
import { CanvasTexture, CylinderGeometry, DoubleSide, PlaneGeometry, SphereGeometry, SRGBColorSpace, type Texture } from 'three'
import type { Vec3 } from '@/scenes/shared/placement'
import { FLAG_CLOTH_IMAGE, FLAG_HEIGHT } from './layout'

// A flag the way the Apollo crews planted theirs: there is no air to hold the cloth out, so it
// hangs from a rod across its top. The cloth carries the team's logo. The pole stands on its
// origin and the cloth reaches toward +x.

/** The cloth is square, like the logo on it. */
const CLOTH_SIZE = 10
/** How far below the top of the pole the rod is. */
const ROD_DROP = 3.2
/** The pole goes on below the origin, so it still reaches the ground on a slope. */
const POLE_BURIED = 3

const POLE = new CylinderGeometry(0.4, 0.4, FLAG_HEIGHT + POLE_BURIED, 12)
const ROD = new CylinderGeometry(0.16, 0.16, CLOTH_SIZE + 0.9, 8).rotateZ(Math.PI / 2)
const KNOB = new SphereGeometry(0.9, 16, 12)
const CLOTH = rippled(new PlaneGeometry(CLOTH_SIZE, CLOTH_SIZE, 20, 6))

/** Folds frozen into the cloth: none where the rod and the pole hold it, deepest at the free corner. */
function rippled(plane: PlaneGeometry): PlaneGeometry {
  const position = plane.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i) / CLOTH_SIZE + 0.5
    const down = 0.5 - position.getY(i) / CLOTH_SIZE
    position.setZ(i, Math.sin(across * Math.PI * 2.5) * 0.4 * across * (0.2 + 0.8 * down))
  }
  plane.computeVertexNormals()
  return plane
}

const cloths = new WeakMap<Texture, CanvasTexture>()

/** The logo printed in the middle of a cream cloth. Every flag shares the one picture. */
function clothOf(logo: Texture): CanvasTexture {
  const known = cloths.get(logo)
  if (known) return known

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    const image = logo.image as CanvasImageSource & { width: number; height: number }
    const scale = (size * 0.9) / Math.max(image.width, image.height)
    const width = image.width * scale
    const height = image.height * scale
    context.fillStyle = '#fbfaf5'
    context.fillRect(0, 0, size, size)
    context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height)
  }
  const cloth = new CanvasTexture(canvas)
  cloth.colorSpace = SRGBColorSpace
  cloth.anisotropy = 4
  cloths.set(logo, cloth)
  return cloth
}

/** A planted flag. `position` is the ground it stands on; its top is `FLAG_HEIGHT` above that. */
export function FlagPole({ position }: { position: Vec3 }) {
  const logo = useTexture(FLAG_CLOTH_IMAGE)
  const rod = FLAG_HEIGHT - ROD_DROP

  return (
    <group position={position}>
      <mesh geometry={POLE} position={[0, (FLAG_HEIGHT - POLE_BURIED) / 2, 0]}>
        <meshStandardMaterial color="#aab0bd" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh geometry={KNOB} position={[0, FLAG_HEIGHT, 0]}>
        <meshStandardMaterial color="#ffd84a" roughness={0.4} />
      </mesh>
      <mesh geometry={ROD} position={[(CLOTH_SIZE + 0.9) / 2, rod, 0]}>
        <meshStandardMaterial color="#aab0bd" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh geometry={CLOTH} position={[CLOTH_SIZE / 2 + 0.6, rod - CLOTH_SIZE / 2 - 0.1, 0]}>
        <meshStandardMaterial map={clothOf(logo)} roughness={0.9} side={DoubleSide} />
      </mesh>
    </group>
  )
}
