import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { BackSide, SRGBColorSpace, type Mesh } from 'three'
import { SKY_TEXTURE } from './world-data'

/** Night-sky photo sphere. It follows the camera so the horizon never gets closer. */
export function Sky() {
  const mesh = useRef<Mesh>(null)
  const texture = useTexture(SKY_TEXTURE, (loaded) => {
    loaded.colorSpace = SRGBColorSpace
  })

  useFrame(({ camera }) => {
    mesh.current?.position.copy(camera.position)
  })

  return (
    // Mirrored on X like A-Frame's <a-sky>, so the picture reads the right way round from inside.
    <mesh ref={mesh} scale={[-1, 1, 1]} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1500, 64, 32]} />
      <meshBasicMaterial map={texture} side={BackSide} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  )
}
