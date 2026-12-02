import { OrbitControls, Stars, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Object3D,
  type PerspectiveCamera,
  type Points,
} from 'three'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import { buildGalaxy, GIANT_SIZE, GLOW_FALLOFF } from './galaxy'
import { GALAXY_URL, SPACE_SHIP_URL } from './layout'

/** Nine stars in ten lie within this distance of the galaxy's centre. */
const GALAXY_RADIUS = 70
/** How the disc is tipped towards the opening view: far from edge on, not quite face on. */
const GALAXY_TILT: [number, number, number] = [0.62, 0, 0.22]
/** Radians a second about the galaxy's own axis. */
const GALAXY_SPIN = 0.02
const SHIP_LENGTH = 22
const CAMERA_START: [number, number, number] = [0, 40, 190]
const CLOSEST = 70
const FARTHEST = 420

// Each star is one point drawn as a round glow. Its width is in scene units, so it shrinks with
// distance like anything else; a glow that would be thinner than the smallest dot the screen can
// show keeps that size and is dimmed by the light it would have lost.
const STAR_VERTEX = /* glsl */ `
  attribute vec3 tint;
  attribute float glow;
  uniform float uScale;
  uniform float uSmallest;
  uniform float uLargest;
  uniform float uGiant;
  uniform float uTime;
  varying vec3 vTint;

  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * seen;

    float away = max(-seen.z, 0.001);
    float wide = glow * uScale / away;
    float drawn = clamp(wide, uSmallest, uLargest);
    float light = min(1.0, (wide * wide) / (drawn * drawn));
    // A star right in front of the camera would fill the screen; let it fade out instead.
    light *= smoothstep(3.0, 18.0, away);

    // Only the showpieces twinkle, each at its own pace.
    float seed = fract(sin(dot(position, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float twinkle = 1.0 + step(uGiant, glow) * 0.3 * sin(uTime * (0.8 + seed * 1.6) + seed * 6.2832);

    vTint = tint * light * twinkle;
    gl_PointSize = drawn;
  }
`

const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vTint;

  void main() {
    vec2 from = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(from, from);
    if (r2 > 1.0) discard;
    float glow = exp(-${GLOW_FALLOFF.toFixed(1)} * r2) - ${Math.exp(-GLOW_FALLOFF).toFixed(5)};
    gl_FragColor = vec4(vTint * glow, 1.0);
  }
`

/** Every point of the model in one list, wherever the file put them, with the colours it gave them. */
function readCloud(model: Object3D): { points: Float32Array; tints: Float32Array } {
  model.updateMatrixWorld(true)
  const clouds: Points[] = []
  model.traverse((child) => {
    if ((child as Points).isPoints) clouds.push(child as Points)
  })
  const total = clouds.reduce((sum, cloud) => sum + cloud.geometry.getAttribute('position').count, 0)
  const points = new Float32Array(total * 3)
  const tints = new Float32Array(total * 3).fill(1)
  const at = new Vector3()
  let next = 0
  for (const cloud of clouds) {
    const position = cloud.geometry.getAttribute('position')
    const color = cloud.geometry.getAttribute('color') as BufferAttribute | undefined
    for (let i = 0; i < position.count; i++, next++) {
      at.fromBufferAttribute(position, i).applyMatrix4(cloud.matrixWorld)
      at.toArray(points, next * 3)
      if (color) tints.set([color.getX(i), color.getY(i), color.getZ(i)], next * 3)
    }
  }
  return { points, tints }
}

/** A soft round patch of warm light for the middle of the galaxy. */
function makeCoreTexture(): CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    const fade = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    fade.addColorStop(0, 'rgba(255, 232, 196, 1)')
    fade.addColorStop(0.18, 'rgba(255, 208, 150, 0.5)')
    fade.addColorStop(0.5, 'rgba(255, 184, 124, 0.1)')
    fade.addColorStop(1, 'rgba(255, 176, 116, 0)')
    context.fillStyle = fade
    context.fillRect(0, 0, size, size)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/**
 * Fifty thousand stars, slowly turning. The model supplies where they are; their colour, brightness
 * and size are worked out in `galaxy.ts`.
 */
function Galaxy() {
  const spin = useRef<Group>(null)
  const stars = useRef<Points<BufferGeometry, ShaderMaterial>>(null)
  const { scene } = useGLTF(GALAXY_URL)

  const { geometry, material, core, turn } = useMemo(() => {
    const cloud = readCloud(scene)
    const galaxy = buildGalaxy(cloud.points, cloud.tints, GALAXY_RADIUS)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(galaxy.positions, 3))
    geometry.setAttribute('tint', new BufferAttribute(galaxy.colors, 3))
    geometry.setAttribute('glow', new BufferAttribute(galaxy.sizes, 1))
    geometry.computeBoundingSphere()
    const material = new ShaderMaterial({
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      uniforms: {
        uScale: { value: 1 },
        uSmallest: { value: 2 },
        uLargest: { value: 160 },
        uGiant: { value: GIANT_SIZE * GALAXY_RADIUS },
        uTime: { value: 0 },
      },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
    return { geometry, material, core: makeCoreTexture(), turn: galaxy.turn }
  }, [scene])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
      core.dispose()
    },
    [geometry, material, core],
  )

  useFrame((state, delta) => {
    // Turning the way that leaves the arms trailing behind.
    if (spin.current) spin.current.rotation.y += delta * GALAXY_SPIN * turn
    const uniforms = stars.current?.material.uniforms
    if (!uniforms) return
    const pixels = state.size.height * state.viewport.dpr
    // Pixels that one scene unit covers at a distance of one unit.
    uniforms.uScale!.value = pixels * 0.5 * state.camera.projectionMatrix.elements[5]!
    uniforms.uSmallest!.value = 2.2 * state.viewport.dpr
    uniforms.uLargest!.value = 160 * state.viewport.dpr
    uniforms.uTime!.value = state.clock.elapsedTime
  })

  return (
    <group rotation={GALAXY_TILT}>
      <group ref={spin}>
        <points ref={stars} geometry={geometry} material={material} />
        <sprite scale={[GALAXY_RADIUS * 0.8, GALAXY_RADIUS * 0.8, 1]}>
          <spriteMaterial map={core} blending={AdditiveBlending} opacity={0.55} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>
    </group>
  )
}

/**
 * On a tall, narrow screen the galaxy is wider than the opening view; start further back, far
 * enough to take in the ship waiting beside it too.
 */
function FitToScreen() {
  const get = useThree((three) => three.get)

  useLayoutEffect(() => {
    const { camera, size } = get()
    if (size.width === 0 || size.height === 0) return
    const lens = camera as PerspectiveCamera
    const halfWidth = Math.tan((lens.fov * Math.PI) / 360) * (size.width / size.height)
    const needed = Math.min(FARTHEST, (GALAXY_RADIUS * 1.2) / halfWidth)
    if (camera.position.length() < needed) camera.position.setLength(needed)
  }, [get])

  return null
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
      aria-label="우주 공간. 노란 중심에서 푸른 나선팔이 뻗은 은하가 천천히 돌고, 갤러리로 돌아가는 우주선이 떠 있습니다."
      dpr={[1, 2]}
      camera={{ fov: 55, near: 1, far: 4000, position: CAMERA_START }}
    >
      <FitToScreen />
      <color attach="background" args={['#020207']} />
      <Stars radius={900} depth={300} count={6000} factor={40} saturation={0} fade speed={0.3} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[60, 80, 120]} intensity={2.4} />
      <Suspense fallback={null}>
        <Galaxy />
        <ReturnShip onReturn={onReturn} />
      </Suspense>
      <OrbitControls enablePan={false} enableDamping minDistance={CLOSEST} maxDistance={FARTHEST} autoRotate autoRotateSpeed={0.25} />
    </Canvas>
  )
}

useGLTF.preload(GALAXY_URL)
useGLTF.preload(SPACE_SHIP_URL)
