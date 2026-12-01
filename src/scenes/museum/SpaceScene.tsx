import { OrbitControls, Stars, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import { AdditiveBlending, Box3, Vector3, type Group, type Points, type PointsMaterial } from 'three'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import { GALAXY_URL, SPACE_SHIP_URL } from './layout'

/** The galaxy model is a few units across; this makes it fill the view. */
const GALAXY_SIZE = 150
const SHIP_LENGTH = 22

/** Fifty thousand coloured points, slowly turning. */
function Galaxy() {
  const spin = useRef<Group>(null)
  const { scene } = useGLTF(GALAXY_URL)
  const pixelRatio = useThree((three) => three.viewport.dpr)

  // Centre the cloud on the origin and scale it up; the model's own origin is off to one side.
  const { object, offset, scale } = useMemo(() => {
    const clone = scene.clone(true)
    const box = new Box3().setFromObject(clone)
    const size = box.getSize(new Vector3())
    const factor = GALAXY_SIZE / Math.max(size.x, size.y, size.z)
    clone.traverse((child) => {
      const points = child as Points
      if (!points.isPoints) return
      const material = (points.material as PointsMaterial).clone()
      // Small, faint dots that add up: where stars crowd together the glow builds, so the core
      // and the arms show instead of one flat white disc.
      material.sizeAttenuation = false
      material.size = 1.3 * pixelRatio
      material.transparent = true
      material.opacity = 0.3
      material.blending = AdditiveBlending
      material.depthWrite = false
      points.material = material
    })
    return { object: clone, offset: box.getCenter(new Vector3()).multiplyScalar(-factor), scale: factor }
  }, [scene, pixelRatio])

  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.03
  })

  return (
    <group ref={spin} rotation={[0.35, 0, 0.15]}>
      <primitive object={object} position={offset} scale={scale} />
    </group>
  )
}

/** The ship back to the gallery, bobbing where it is easy to click. */
function ReturnShip({ onReturn }: { onReturn: () => void }) {
  const ship = useRef<Group>(null)
  const time = useRef(0)
  const { scene } = useGLTF(SPACE_SHIP_URL)

  const { object, offset, scale } = useMemo(() => {
    const clone = scene.clone(true)
    const box = new Box3().setFromObject(clone)
    const size = box.getSize(new Vector3())
    const factor = SHIP_LENGTH / Math.max(size.x, size.y, size.z)
    return { object: clone, offset: box.getCenter(new Vector3()).multiplyScalar(-factor), scale: factor }
  }, [scene])

  useFrame((_, delta) => {
    time.current += delta
    if (!ship.current) return
    ship.current.position.y = -18 + Math.sin(time.current * 1.2) * 1.5
    ship.current.rotation.z = Math.sin(time.current * 0.8) * 0.06
  })

  return (
    <group ref={ship} position={[48, -18, 62]} rotation={[0.15, -2.2, 0]}>
      <primitive object={object} position={offset} scale={scale} />
      <ClickTarget position={[0, 0, 0]} onActivate={onReturn}>
        <sphereGeometry args={[SHIP_LENGTH * 0.6, 12, 8]} />
      </ClickTarget>
    </group>
  )
}

/**
 * What the 2022 gallery hid behind the picture of Rubin's galaxy: step through the frame and you are
 * floating in front of a galaxy, with a ship waiting to take you back. Nothing to walk on here, so
 * the camera orbits instead.
 */
export function SpaceScene({ onReturn }: { onReturn: () => void }) {
  return (
    <Canvas
      role="img"
      aria-label="우주 공간. 수만 개의 점으로 이루어진 은하가 천천히 돌고, 갤러리로 돌아가는 우주선이 떠 있습니다."
      dpr={[1, 2]}
      camera={{ fov: 55, near: 1, far: 4000, position: [0, 40, 190] }}
    >
      <color attach="background" args={['#020207']} />
      <Stars radius={900} depth={300} count={6000} factor={40} saturation={0} fade speed={0.3} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[60, 80, 120]} intensity={2.4} />
      <Suspense fallback={null}>
        <Galaxy />
        <ReturnShip onReturn={onReturn} />
      </Suspense>
      <OrbitControls enablePan={false} enableDamping minDistance={70} maxDistance={420} autoRotate autoRotateSpeed={0.25} />
    </Canvas>
  )
}

useGLTF.preload(GALAXY_URL)
useGLTF.preload(SPACE_SHIP_URL)
