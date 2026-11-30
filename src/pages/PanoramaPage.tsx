import { OrbitControls, useProgress, useTexture } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Suspense, useEffect } from 'react'
import { BackSide, MathUtils, SRGBColorSpace, type PerspectiveCamera } from 'three'
import { PlaceHeader } from '@/components/PlaceHeader'
import { usePageTitle } from '@/hooks/usePageTitle'

const PANORAMA = { src: '/textures/pano-aurora.webp', place: 'Talkeetna, Alaska', caption: '오로라가 뜬 밤' }

function Sphere() {
  const texture = useTexture(PANORAMA.src, (loaded) => {
    loaded.colorSpace = SRGBColorSpace
  })

  return (
    // Mirrored on X so the photo reads the right way round from the inside.
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[50, 64, 32]} />
      <meshBasicMaterial map={texture} side={BackSide} toneMapped={false} />
    </mesh>
  )
}

/** The wheel narrows or widens the field of view: the only "zoom" that makes sense inside a photo sphere. */
function WheelZoom() {
  const camera = useThree((three) => three.camera as PerspectiveCamera)
  const element = useThree((three) => three.gl.domElement)

  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      camera.fov = MathUtils.clamp(camera.fov + event.deltaY * 0.03, 35, 90)
      camera.updateProjectionMatrix()
    }
    element.addEventListener('wheel', onWheel, { passive: true })
    return () => element.removeEventListener('wheel', onWheel)
  }, [camera, element])

  return null
}

/** 360° photo of a real night sky. Drag to look around. */
export default function PanoramaPage() {
  usePageTitle('360° Star View')
  const { active } = useProgress()

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 0.1], fov: 75 }}>
        <Suspense fallback={null}>
          <Sphere />
        </Suspense>
        {/* The camera orbits a point a hair in front of itself, which reads as turning its head. */}
        <OrbitControls enableZoom={false} enablePan={false} enableDamping rotateSpeed={-0.35} autoRotate autoRotateSpeed={0.2} />
        <WheelZoom />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4">
        <div className="pointer-events-auto">
          <PlaceHeader title="360° Star View" subtitle="드래그해서 둘러보고, 휠로 당겨 보세요" backTo="/observatory" backLabel="천문대로 돌아가기" />
        </div>
        <p className="self-start rounded-full border bg-card/80 px-4 py-2 text-sm shadow-lg backdrop-blur">
          <strong className="font-semibold">{PANORAMA.place}</strong>
          <span className="text-muted-foreground"> · {PANORAMA.caption}</span>
        </p>
      </div>

      {active && (
        <p role="status" className="absolute inset-0 flex items-center justify-center bg-background text-sm text-muted-foreground">
          밤하늘을 불러오는 중…
        </p>
      )}
    </main>
  )
}
