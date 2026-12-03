import { useGLTF, useTexture } from '@react-three/drei'
import { CuboidCollider, Physics, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { Suspense, useMemo } from 'react'
import { SRGBColorSpace, Vector3, type Mesh, type Texture } from 'three'
import { PICTURE_BY_ID, type Picture } from '@/data/gallery'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import { Label } from '@/scenes/shared/Label'
import type { LabelOptions } from '@/scenes/shared/label-texture'
import { Player } from '@/scenes/shared/Player'
import type { ProximityPoint } from '@/scenes/shared/proximity'
import { ProximityWatcher } from '@/scenes/shared/ProximityWatcher'
import { SceneCanvas } from '@/scenes/shared/SceneCanvas'
import { SceneReady } from '@/scenes/shared/SceneReady'
import { buildTrimesh, legacyRotation } from '@/scenes/shared/transforms'
import { museumPaused, useMuseumStore, type MuseumTarget } from '@/store/museum'
import { Elevator } from './Elevator'
import { GALLERY_ELEVATORS, GALLERY_HALL, GALLERY_PORTAL_SPAWN, GALLERY_SPAWN, HANGINGS, MUSEUM_PLAYER_SCALE, type Hanging } from './layout'

/** The player's position on this floor. */
const position = new Vector3()

const CAPTION_SIZE = [4.8, 1.5] as const

function captionOf(picture: Picture): LabelOptions {
  return {
    width: 768,
    height: 240,
    background: 'rgba(15, 23, 42, 0.72)',
    color: '#ffffff',
    lines: [
      { text: picture.title, size: 58, weight: 800 },
      { text: `${picture.subtitle} · ${picture.kind}`, size: 34, color: '#cbd5e1' },
      { text: `${picture.constellation} · ${picture.distance}`, size: 34, color: '#fde68a' },
    ],
  }
}

const HUNG = HANGINGS.flatMap((hanging) => {
  const picture = PICTURE_BY_ID.get(hanging.id)
  return picture ? [{ hanging, picture, caption: captionOf(picture) }] : []
})

const POINTS: readonly ProximityPoint[] = [
  // Stand in front of a picture (they all face +Z) to look at it.
  ...HUNG.map(({ hanging }) => ({ id: `picture:${hanging.id}`, x: hanging.position[0], z: hanging.position[2] + 4, radius: 5 })),
  // In front of either lift: their doors face the middle of the hall.
  ...GALLERY_ELEVATORS.map(({ position }) => ({ id: 'elevator', x: position[0], z: position[2] - Math.sign(position[2]) * 3, radius: 7 })),
]

const setNear = (id: string | null) => useMuseumStore.getState().setNear(id as MuseumTarget | null)

/** Largest size with the image's own proportions that fits the box it was hung in. */
function fit(texture: Texture, box: Hanging['box']): [number, number] {
  const image = texture.image as { width?: number; height?: number } | undefined
  const aspect = image?.width && image.height ? image.width / image.height : box[0] / box[1]
  return aspect > box[0] / box[1] ? [box[0], box[0] / aspect] : [box[1] * aspect, box[1]]
}

function FramedPicture({ hanging, picture, caption }: (typeof HUNG)[number]) {
  const texture = useTexture(picture.src, (loaded) => {
    loaded.colorSpace = SRGBColorSpace
  })
  const activate = useMuseumStore((state) => state.activate)
  const [width, height] = useMemo(() => fit(texture, hanging.box), [texture, hanging.box])
  const [x, y, z] = hanging.position

  return (
    <>
      {/* a dark mount behind the print */}
      <mesh position={[x, y, z + 0.03]}>
        <planeGeometry args={[width + 0.3, height + 0.3]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>
      <mesh position={[x, y, z + 0.05]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <Label position={[x, hanging.captionY, z + 0.05]} size={CAPTION_SIZE} label={caption} transparent />
      <ClickTarget position={[x, y, z + 0.1]} onActivate={() => activate(`picture:${hanging.id}`)}>
        <boxGeometry args={[width + 0.3, height + 0.3, 0.2]} />
      </ClickTarget>
    </>
  )
}

/**
 * The hall itself. Its lighting is painted into the texture, so the material must be shown as it is:
 * tone mapping (meant for lit scenes) would wash it out.
 */
function Hall() {
  const { scene } = useGLTF(GALLERY_HALL.url)
  const object = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((child) => {
      const mesh = child as Mesh
      if (!mesh.isMesh) return
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mesh.material = materials.map((material) => {
        const copy = material.clone()
        copy.toneMapped = false
        return copy
      })[0] as Mesh['material']
    })
    return clone
  }, [scene])
  const rotation = useMemo(() => legacyRotation(GALLERY_HALL.rotationDeg), [])
  const trimesh = useMemo(() => buildTrimesh(object), [object])

  return (
    <RigidBody type="fixed" colliders={false} position={GALLERY_HALL.position} rotation={rotation}>
      <primitive object={object} />
      <TrimeshCollider args={[trimesh.vertices, trimesh.indices]} />
    </RigidBody>
  )
}

/** Second floor of the museum: a long hall of space photographs. */
export function GalleryScene({ fromPortal }: { fromPortal: boolean }) {
  return (
    <SceneCanvas label="박물관 2층. 긴 전시실에 천체 사진 열 장이 걸려 있습니다." camera={{ fov: 60, near: 0.1, far: 600, position: [0, 6, 53] }}>
      <color attach="background" args={['#b9cdea']} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[-10, 30, 20]} intensity={1.2} />
      {/* from the other end, so the lift behind the arriving visitor and the backs of the partitions are not left dark */}
      <directionalLight position={[10, 20, -30]} intensity={0.7} />
      <Suspense fallback={null}>
        <Physics timeStep="vary">
          <Hall />
          {/* in case the hall's floor has a seam */}
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[80, 1, 80]} position={[0, -1.6, 0]} />
          </RigidBody>
          {GALLERY_ELEVATORS.map((placement) => (
            <Elevator key={placement.position.join()} placement={placement} />
          ))}
          {HUNG.map((entry) => (
            <FramedPicture key={entry.hanging.id} {...entry} />
          ))}
          <Player
            spawn={fromPortal ? GALLERY_PORTAL_SPAWN : GALLERY_SPAWN}
            scale={MUSEUM_PLAYER_SCALE}
            tracker={position}
            isPaused={museumPaused}
          />
          <SceneReady />
        </Physics>
        <ProximityWatcher points={POINTS} tracker={position} onChange={setNear} />
      </Suspense>
    </SceneCanvas>
  )
}
